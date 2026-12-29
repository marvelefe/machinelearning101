import { describe, expect, it } from 'vitest';
import { useModuleStore } from '~/stores/module';
import { generatePython, supportsPythonExport } from '~/utils/python-export';
import { createTestPinia } from './helpers/pinia';

const points = [
  { features: [-1.5, 2], label: 0 },
  { features: [0, 1], label: 0 },
  { features: [3, 4], label: 1 },
  { features: [5, 6], label: 1 },
];

describe('Python export', () => {
  it('includes the current samples and trains linear regression for the selected epochs', () => {
    const code = generatePython('linear-regression', {
      dataset: 'noisy-linear', learningRate: 0.025, epochs: 80,
    }, points);

    expect(code).toContain('noisy-linear');
    expect(code).toContain('X = [[-1.5,2],[0,1],[3,4],[5,6]]');
    expect(code).toContain('y = [0,0,1,1]');
    expect(code).toContain('from sklearn.linear_model import SGDRegressor');
    expect(code).toContain('penalty=None');
    expect(code).toContain('learning_rate="constant", eta0=0.025');
    expect(code).toContain('max_iter=80, tol=None');
    expect(code).toContain('model.fit(X, y)');
    expect(code).toContain('predictions = model.predict(X)');
    expect(code).toContain('mean_squared_error(y, predictions)');
  });

  it.each([[0, 0], [1, 0.25]])('scales L2 strength %s by the sample count', (regularization, alpha) => {
    const code = generatePython('logistic-regression', {
      dataset: 'binary-classification', learningRate: 0.1, epochs: 150, regularization,
    }, points);

    expect(code).toContain('SGDClassifier(');
    expect(code).toContain(`loss="log_loss", penalty="l2", alpha=${alpha}`);
    expect(code).toContain('eta0=0.1');
    expect(code).toContain('max_iter=150');
    expect(code).toContain('accuracy_score(y, predictions)');
  });

  it('reflects changes to the neighbor count, distance metric and data', () => {
    const params = { dataset: 'binary-classification', k: 3, distanceMetric: 'euclidean' };
    const code = generatePython('knn', params, points);
    expect(code).toContain('KNeighborsClassifier(');
    expect(code).toContain('n_neighbors=3, metric="euclidean"');

    const updated = generatePython('knn', { ...params, k: 1, distanceMetric: 'manhattan' }, points.slice(1));
    expect(updated).toContain('n_neighbors=1, metric="manhattan"');
    expect(updated).toContain('y = [0,1,1]');
    expect(updated).toContain('accuracy_score(y, predictions)');
  });

  it.each([['kmeans++', 'k-means++'], ['random', 'random']])(
    'maps %s initialization and clusters without labels', (initialization, init) => {
      const code = generatePython('k-means', {
        dataset: 'blobs', k: 2, initialization, maxIterations: 70, tolerance: 0.0001, stepByStep: true,
      }, points.map(({ features }) => ({ features })));

      expect(code).toContain('KMeans(');
      expect(code).toContain(`n_clusters=2, init="${init}"`);
      expect(code).toContain('max_iter=70, tol=0.0001');
      expect(code).toContain('verbose=1');
      expect(code).not.toContain('y = ');
      expect(code).toContain('model.fit(X)');
      expect(code).toContain('silhouette_score(X, predictions)');
    },
  );

  it('does not export the previous module’s samples while the next dataset loads', () => {
    createTestPinia();
    const store = useModuleStore();
    store.setCurrentModule('linear-regression');
    store.loadDataset(points);
    store.setCurrentModule('k-means');
    expect(generatePython('k-means', { dataset: 'blobs' }, store.dataset)).toBe('');
  });

  it('skips unsupported modules and waits for data', () => {
    expect(supportsPythonExport('svm')).toBe(false);
    expect(generatePython('svm', {}, points)).toBe('');
    expect(generatePython('knn', {}, [])).toBe('');
  });
});
