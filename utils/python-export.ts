import type { DataPoint } from '~/types/dataset';

type ModuleParameters = Record<string, unknown>;

interface Model {
  module: string;
  estimator: string;
  options: string[];
  metric: string;
  unsupervised?: boolean;
}

function trainingOptions(params: ModuleParameters): string[] {
  return [
    `learning_rate="constant", eta0=${Number(params.learningRate)}`,
    `max_iter=${Number(params.epochs)}, tol=None, random_state=42`,
  ];
}

const models: Record<string, (params: ModuleParameters, sampleCount: number) => Model> = {
  'linear-regression': params => ({
    module: 'linear_model',
    estimator: 'SGDRegressor',
    options: [
      'loss="squared_error", penalty=None',
      ...trainingOptions(params),
    ],
    metric: 'mean_squared_error',
  }),
  'logistic-regression': (params, sampleCount) => ({
    module: 'linear_model',
    estimator: 'SGDClassifier',
    options: [
      `loss="log_loss", penalty="l2", alpha=${Number(params.regularization) / sampleCount}`,
      ...trainingOptions(params),
    ],
    metric: 'accuracy_score',
  }),
  knn: params => ({
    module: 'neighbors',
    estimator: 'KNeighborsClassifier',
    options: [`n_neighbors=${Number(params.k)}, metric=${JSON.stringify(params.distanceMetric)}`],
    metric: 'accuracy_score',
  }),
  'k-means': params => ({
    module: 'cluster',
    estimator: 'KMeans',
    options: [
      `n_clusters=${Number(params.k)}, init="${params.initialization === 'random' ? 'random' : 'k-means++'}"`,
      `max_iter=${Number(params.maxIterations)}, tol=${Number(params.tolerance)}`,
      `n_init=1, random_state=42, verbose=${params.stepByStep ? 1 : 0}`,
    ],
    metric: 'silhouette_score',
    unsupervised: true,
  }),
};

/** Whether this module has a scikit-learn equivalent. */
export function supportsPythonExport(moduleId: string): boolean {
  return Object.hasOwn(models, moduleId);
}

/** Build a runnable example using the exact samples from the current experiment. */
export function generatePython(moduleId: string, params: ModuleParameters, dataset: DataPoint[]): string {
  if (!supportsPythonExport(moduleId) || !dataset.length) return '';

  const model = models[moduleId](params, dataset.length);
  const lines = [
    `from sklearn.${model.module} import ${model.estimator}`,
    `from sklearn.metrics import ${model.metric}`,
    '',
    `# Dataset: ${JSON.stringify(params.dataset)} (${dataset.length} samples)`,
    `X = ${JSON.stringify(dataset.map(point => point.features))}`,
  ];
  if (!model.unsupervised) {
    lines.push(`y = ${JSON.stringify(dataset.map(point => point.label))}`);
  }

  lines.push('');
  if (model.module === 'linear_model') {
    lines.push('# SGD updates after each sample, so results may differ from batch training.');
  }
  lines.push(
    `model = ${model.estimator}(`,
    `    ${model.options.join(',\n    ')}`,
    ')',
    `model.fit(${model.unsupervised ? 'X' : 'X, y'})`,
    'predictions = model.predict(X)',
    `print("Training ${model.metric.replaceAll('_', ' ')}:", ${model.metric}(${model.unsupervised ? 'X' : 'y'}, predictions))`,
  );
  return lines.join('\n');
}
