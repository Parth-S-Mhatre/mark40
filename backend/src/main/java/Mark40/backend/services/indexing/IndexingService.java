package Mark40.backend.services.indexing;

import java.time.Instant;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Async;
import org.springframework.web.client.HttpClientErrorException;

import Mark40.backend.entity.IndexStatus;
import Mark40.backend.entity.Repository;
import Mark40.backend.exceptions.BadRequestException;
import Mark40.backend.exceptions.NotFoundException;
import Mark40.backend.repository.RepositoryRepository;
import Mark40.backend.services.UserService;
import Mark40.backend.services.ai.RagSettings;
import Mark40.backend.services.github.GithubApiClient;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class IndexingService {
    private static final int VECTOR_BATCH_SIZE = 32;
    private static final int PROGRESS_EVERY_N_FILES = 5;

    private final RepositoryRepository repositoryRepository;
    private final UserService userService;
    private final GithubApiClient gitHubApiClient;
    private final CodeFileFilter fileFilter;
    private final CodeChunker codeChunker;
    private final VectorStore vectorStore;

    @Value("${app.indexing.max-file-bytes:102400}")
    private long maxFileBytes;

    public Repository startIndexing(UUID repoId, UUID userId) {
        Repository repo = repositoryRepository.findByIdAndUserId(repoId, userId)
                .orElseThrow(() -> new NotFoundException("Repository not found"));

        if (repo.getIndexStatus() == IndexStatus.INDEXING) {
            throw new BadRequestException("Repository is already being indexed");
        }

        repo.setIndexStatus(IndexStatus.INDEXING);
        repo.setFilesProcessed(0);
        repo.setFilesTotal(0);
        repo.setChunkCount(0);
        repo.setErrorMessage(null);
        repo.setUpdatedAt(Instant.now());
        return repositoryRepository.save(repo);
    }

    @Async("indexingExecutor")
    public void indexAsync(UUID repoId, UUID userId) {
        try {
            doIndex(repoId, userId);
        } catch (Exception ex) {
            log.error("Indexing failed for repo {}", repoId, ex);
            markFailed(repoId, ex.getMessage());
        }
    }


    private void doIndex(UUID repoId, UUID userId) {
        Repository repo = repositoryRepository.findById(repoId)
                .orElseThrow(() -> new NotFoundException("Repository not found"));
        String token = userService.decryptAccessToken(userService.requiredById(userId));

        deleteExistingVectors(repoId.toString());

        Map<String, Object> tree = gitHubApiClient.getRepoTree(
                token, repo.getOwner(), repo.getName(), repo.getDefaultBranch());
        List<String> filePaths = listIndexableFiles(tree);

        updateProgress(repoId, filePaths.size(), 0, 0, IndexStatus.INDEXING, null);

        List<Document> batch = new ArrayList<>();
        int processed = 0;
        int indexedChunks = 0;

        for (String path : filePaths) {
            try {
                Map<String, Object> file = gitHubApiClient.getFileContent(
                        token, repo.getOwner(), repo.getName(), path);
                String content = decodeFileContent(file);
                List<Document> chunks = codeChunker.chunkFile(repoId.toString(), path, content);
                batch.addAll(chunks);
            } catch (Exception ex) {
                log.warn("Skipping file {} in {}: {}", path, repo.getFullName(), ex.getMessage());
            }

            while (batch.size() >= VECTOR_BATCH_SIZE) {
                List<Document> currentBatch = new ArrayList<>(batch.subList(0, VECTOR_BATCH_SIZE));
                indexedChunks += addBatchWithSafetyIsolation(currentBatch, repo.getFullName());
                batch.subList(0, VECTOR_BATCH_SIZE).clear();
            }

            processed++;
            if (processed % PROGRESS_EVERY_N_FILES == 0 || processed == filePaths.size()) {
                updateProgress(repoId, filePaths.size(), processed, indexedChunks, IndexStatus.INDEXING, null);
            }
        }

        if (!batch.isEmpty()) {
            indexedChunks += addBatchWithSafetyIsolation(batch, repo.getFullName());
        }

        markReady(repoId, filePaths.size(), processed, indexedChunks, repo.getFullName());
    }

    /**
     * NVIDIA may reject a batch because one code chunk triggers its input screening.
     * Split only those rejected batches until the offending chunk is identified;
     * keep valid chunks and omit the rejected input without logging its contents.
     */
    private int addBatchWithSafetyIsolation(List<Document> documents, String fullName) {
        try {
            vectorStore.add(documents);
            return documents.size();
        } catch (HttpClientErrorException ex) {
            boolean safetyRejected = ex.getStatusCode().value() == HttpStatus.UNPROCESSABLE_ENTITY.value()
                    && ex.getResponseBodyAsString().toLowerCase().contains("content safety screening");
            if (!safetyRejected) {
                throw ex;
            }

            if (documents.size() == 1) {
                Object filePath = documents.get(0).getMetadata().getOrDefault("filePath", "unknown file");
                log.warn("Omitting one chunk from {} ({}) because NVIDIA content screening rejected it",
                        fullName, filePath);
                return 0;
            }

            int middle = documents.size() / 2;
            int indexed = addBatchWithSafetyIsolation(documents.subList(0, middle), fullName);
            indexed += addBatchWithSafetyIsolation(documents.subList(middle, documents.size()), fullName);
            return indexed;
        }
    }

    private String decodeFileContent(Map<String, Object> file) {
        Object encodedContent = file == null ? null : file.get("content");
        if (!(encodedContent instanceof String content) || content.isBlank()) {
            return "";
        }

        String encoding = String.valueOf(file.getOrDefault("encoding", "base64"));
        if (!"base64".equalsIgnoreCase(encoding)) {
            throw new IllegalArgumentException("Unsupported GitHub file encoding: " + encoding);
        }
        return new String(Base64.getMimeDecoder().decode(content), StandardCharsets.UTF_8);
    }


    @SuppressWarnings("unchecked")
    private List<String> listIndexableFiles(Map<String, Object> tree) {
        if (tree == null || tree.get("tree") == null) {
            return List.of();
        }

        List<Map<String, Object>> entries = (List<Map<String, Object>>) tree.get("tree");
        return entries.stream()
                .filter(entry -> "blob".equals(String.valueOf(entry.get("type"))))
                .filter(entry -> {
                    String path = String.valueOf(entry.get("path"));
                    long size = entry.get("size") instanceof Number n ? n.longValue() : 0L;
                    return fileFilter.isEligible(path, size, maxFileBytes);
                })
                .map(entry -> String.valueOf(entry.get("path")))
                .toList();
    }

    private void deleteExistingVectors(String repoId) {
        try {
            var filter = new FilterExpressionBuilder().eq(RagSettings.METADATA_REPO_ID, repoId).build();
            vectorStore.delete(filter);
        } catch (Exception ex) {
            log.warn("Could not delete existing vectors for repo {}: {}", repoId, ex.getMessage());
        }
    }

    @Transactional
    protected void updateProgress(
            UUID repoId,
            int total,
            int processed,
            int chunks,
            IndexStatus status,
            String error) {
        repositoryRepository.findById(repoId).ifPresent(repo -> {
            repo.setFilesTotal(total);
            repo.setFilesProcessed(processed);
            repo.setChunkCount(chunks);
            repo.setIndexStatus(status);
            repo.setErrorMessage(error);
            repo.setUpdatedAt(Instant.now());
            repositoryRepository.save(repo);
        });
    }

    @Transactional
    protected void markReady(UUID repoId, int totalFiles, int processedFiles, int totalChunks, String fullName) {
        repositoryRepository.findById(repoId).ifPresent(repo -> {
            repo.setIndexStatus(IndexStatus.READY);
            repo.setFilesTotal(totalFiles);
            repo.setFilesProcessed(processedFiles);
            repo.setChunkCount(totalChunks);
            repo.setIndexedAt(Instant.now());
            repo.setErrorMessage(null);
            repo.setUpdatedAt(Instant.now());
            repositoryRepository.save(repo);
        });
        log.info("Indexed {} files ({} chunks) for {}", processedFiles, totalChunks, fullName);
    }

    @Transactional
    protected void markFailed(UUID repoId, String message) {
        repositoryRepository.findById(repoId).ifPresent(repo -> {
            repo.setIndexStatus(IndexStatus.FAILED);
            repo.setErrorMessage(message != null && message.length() > 2000
                    ? message.substring(0, 2000)
                    : message);
            repo.setUpdatedAt(Instant.now());
            repositoryRepository.save(repo);
        });
    }

}
