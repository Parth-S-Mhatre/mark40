package Mark40.backend.services.ai;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.ai.document.Document;
import org.springframework.ai.embedding.BatchingStrategy;
import org.springframework.ai.embedding.Embedding;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.EmbeddingOptions;
import org.springframework.ai.embedding.EmbeddingRequest;
import org.springframework.ai.embedding.EmbeddingResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.util.Assert;
import org.springframework.web.client.RestClient;

/** NVIDIA NIM embedding adapter that sends passage mode for documents and query mode for searches. */
@Component
@Profile("nvidia")
public class NvidiaNimEmbeddingModel implements EmbeddingModel {

    private static final ParameterizedTypeReference<Map<String, Object>> RESPONSE_TYPE =
            new ParameterizedTypeReference<>() { };

    private final RestClient restClient;
    private final String model;
    private final int dimensions;

    public NvidiaNimEmbeddingModel(
            RestClient.Builder restClientBuilder,
            @Value("${app.nvidia.embedding.base-url}") String baseUrl,
            @Value("${app.nvidia.embedding.api-key}") String apiKey,
            @Value("${app.nvidia.embedding.model}") String model,
            @Value("${app.nvidia.embedding.dimensions}") int dimensions) {
        Assert.hasText(apiKey, "NVIDIA_API_KEY is required when the nvidia profile is active");
        this.restClient = restClientBuilder
                .baseUrl(baseUrl)
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, "application/json")
                .build();
        this.model = model;
        this.dimensions = dimensions;
    }

    @Override
    public EmbeddingResponse call(EmbeddingRequest request) {
        return embedResponse(request.getInstructions(), "query");
    }

    @Override
    public float[] embed(String text) {
        return embedTexts(List.of(text), "query").get(0);
    }

    @Override
    public float[] embed(Document document) {
        return embedTexts(List.of(getEmbeddingContent(document)), "passage").get(0);
    }

    @Override
    public List<float[]> embed(List<Document> documents, EmbeddingOptions options, BatchingStrategy batchingStrategy) {
        List<float[]> embeddings = new ArrayList<>(documents.size());
        for (List<Document> batch : batchingStrategy.batch(documents)) {
            List<String> texts = batch.stream().map(this::getEmbeddingContent).toList();
            embeddings.addAll(embedTexts(texts, "passage"));
        }
        Assert.isTrue(embeddings.size() == documents.size(),
                "Embeddings must have the same number as documents");
        return embeddings;
    }

    @Override
    public int dimensions() {
        return dimensions;
    }

    private EmbeddingResponse embedResponse(List<String> texts, String inputType) {
        List<float[]> vectors = embedTexts(texts, inputType);
        List<Embedding> results = new ArrayList<>(vectors.size());
        for (int index = 0; index < vectors.size(); index++) {
            results.add(new Embedding(vectors.get(index), index));
        }
        return new EmbeddingResponse(results);
    }

    private List<float[]> embedTexts(List<String> texts, String inputType) {
        Map<String, Object> requestBody = Map.of(
                "input", texts,
                "model", model,
                "input_type", inputType,
                "dimensions", dimensions,
                "encoding_format", "float");

        Map<String, Object> response = restClient.post()
                .uri("/embeddings")
                .body(requestBody)
                .retrieve()
                .body(RESPONSE_TYPE);
        Assert.notNull(response, "NVIDIA NIM returned an empty embedding response");

        Object dataValue = response.get("data");
        Assert.isInstanceOf(List.class, dataValue, "NVIDIA NIM response did not include embedding data");
        List<?> data = (List<?>) dataValue;
        Assert.isTrue(data.size() == texts.size(), "NVIDIA NIM returned an unexpected number of embeddings");

        List<float[]> vectors = new ArrayList<>(data.size());
        for (Object item : data) {
            Assert.isInstanceOf(Map.class, item, "NVIDIA NIM returned an invalid embedding entry");
            Object embeddingValue = ((Map<?, ?>) item).get("embedding");
            Assert.isInstanceOf(List.class, embeddingValue, "NVIDIA NIM returned an invalid embedding vector");
            List<?> values = (List<?>) embeddingValue;
            Assert.isTrue(values.size() == dimensions, "NVIDIA NIM returned an unexpected embedding dimension");

            float[] vector = new float[values.size()];
            for (int index = 0; index < values.size(); index++) {
                vector[index] = ((Number) values.get(index)).floatValue();
            }
            vectors.add(vector);
        }
        return vectors;
    }
}
