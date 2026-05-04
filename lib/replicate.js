import Replicate from 'replicate';

let replicateClient = null;

export function getReplicateClient() {
  if (!replicateClient) {
    replicateClient = new Replicate({
      auth: process.env.REPLICATE_API_TOKEN,
    });
  }
  return replicateClient;
}

export async function createPrediction(modelId, input) {
  const replicate = getReplicateClient();
  const prediction = await replicate.predictions.create({
    model: modelId,
    input,
  });
  return prediction;
}

export async function getPrediction(predictionId) {
  const replicate = getReplicateClient();
  const prediction = await replicate.predictions.get(predictionId);
  return prediction;
}

export async function cancelPrediction(predictionId) {
  const replicate = getReplicateClient();
  await replicate.predictions.cancel(predictionId);
}
