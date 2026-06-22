/**
 * Matrix operations and OLS Multiple Linear Regression Solver in pure TypeScript.
 * Allows the dashboard to perform genuine, real-time data science modeling
 * on the preset dataset or any user-uploaded CSV.
 */

// Matrix transpose: A^T
export function transpose(A: number[][]): number[][] {
  const m = A.length;
  const n = A[0].length;
  const AT: number[][] = Array.from({ length: n }, () => Array(m).fill(0));
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      AT[j][i] = A[i][j];
    }
  }
  return AT;
}

// Matrix multiplication: A * B
export function multiply(A: number[][], B: number[][]): number[][] {
  const m = A.length;
  const n = A[0].length;
  const p = B[0].length;
  if (n !== B.length) {
    throw new Error(`Matrix multiplication dimensions mismatch: ${n} !== ${B.length}`);
  }
  const C: number[][] = Array.from({ length: m }, () => Array(p).fill(0));
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < p; j++) {
      let sum = 0;
      for (let k = 0; k < n; k++) {
        sum += A[i][k] * B[k][j];
      }
      C[i][j] = sum;
    }
  }
  return C;
}

// Matrix inversion using Gauss-Jordan elimination: A^-1
export function invert(A: number[][]): number[][] {
  const n = A.length;
  if (n !== A[0].length) {
    throw new Error("Only square matrices can be inverted");
  }

  // Create identity matrix and augment
  const aug: number[][] = A.map((row, i) => [
    ...row,
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  ]);

  for (let i = 0; i < n; i++) {
    // Find pivot
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(aug[k][i]) > Math.abs(aug[maxRow][i])) {
        maxRow = k;
      }
    }

    // Swap rows
    const temp = aug[i];
    aug[i] = aug[maxRow];
    aug[maxRow] = temp;

    const pivot = aug[i][i];
    if (Math.abs(pivot) < 1e-10) {
      throw new Error("Matrix is singular and cannot be inverted");
    }

    // Divide pivot row
    for (let j = i; j < 2 * n; j++) {
      aug[i][j] /= pivot;
    }

    // Eliminate other rows
    for (let k = 0; k < n; k++) {
      if (k !== i) {
        const factor = aug[k][i];
        for (let j = i; j < 2 * n; j++) {
          aug[k][j] -= factor * aug[i][j];
        }
      }
    }
  }

  // Extract inverted matrix
  return aug.map((row) => row.slice(n));
}

export interface RegressionResult {
  intercept: number;
  coefficients: Record<string, number>; // featureName -> coefficient
  rSquared: number;
  adjustedRSquared: number;
  predictions: number[];
  residuals: number[];
  meanSquaredError: number;
  featureImportance: Record<string, number>; // normalized absolute coefficients
  pearsonCorrelation: Record<string, Record<string, number>>; // correlation matrix
}

/**
 * Fits a Multiple Linear Regression model: Y = b0 + b1*X1 + b2*X2 + ...
 * @param data Array of records
 * @param features Names of feature columns
 * @param target Name of the target column
 */
export function fitMultipleLinearRegression(
  data: Record<string, any>[],
  features: string[],
  target: string
): RegressionResult {
  const N = data.length;
  const M = features.length;

  if (N <= M + 1) {
    throw new Error("Insufficient data points to fit the model. Need more samples.");
  }

  // Prepare Y (N x 1 matrix)
  const Y: number[][] = data.map((d) => [Number(d[target])]);

  // Prepare X (N x (M+1) matrix, first column is 1 for intercept)
  const X: number[][] = data.map((d) => [
    1,
    ...features.map((f) => Number(d[f] ?? 0)),
  ]);

  // OLS calculation: beta = (X^T * X)^-1 * X^T * Y
  const XT = transpose(X);
  const XTX = multiply(XT, X);
  const XTX_inv = invert(XTX);
  const XTY = multiply(XT, Y);
  const betaMatrix = multiply(XTX_inv, XTY);

  // Extract coefficients
  const beta = betaMatrix.map((row) => row[0]);
  const intercept = beta[0];
  const coefficients: Record<string, number> = {};
  features.forEach((feature, index) => {
    coefficients[feature] = beta[index + 1];
  });

  // Calculate predictions and metrics
  const predictions: number[] = [];
  const residuals: number[] = [];
  let sumSquaredResiduals = 0;
  let sumY = 0;

  for (let i = 0; i < N; i++) {
    let pred = intercept;
    features.forEach((f, idx) => {
      pred += (data[i][f] ?? 0) * coefficients[f];
    });
    predictions.push(pred);
    const actual = Number(data[i][target]);
    const residual = actual - pred;
    residuals.push(residual);
    sumSquaredResiduals += residual * residual;
    sumY += actual;
  }

  const meanY = sumY / N;
  let totalSumSquares = 0;
  for (let i = 0; i < N; i++) {
    const diff = Number(data[i][target]) - meanY;
    totalSumSquares += diff * diff;
  }

  const rSquared = totalSumSquares === 0 ? 0 : 1 - sumSquaredResiduals / totalSumSquares;
  
  // Adjusted R^2 = 1 - [(1 - R^2)*(N - 1) / (N - M - 1)]
  const adjustedRSquared =
    N - M - 1 <= 0
      ? rSquared
      : 1 - ((1 - rSquared) * (N - 1)) / (N - M - 1);

  const meanSquaredError = sumSquaredResiduals / N;

  // Compute Relative Feature Importance
  // Calculated using beta_j * standard_deviation(X_j) to account for scale difference
  const standardDeviations: Record<string, number> = {};
  features.forEach((f) => {
    const mean = data.reduce((acc, curr) => acc + Number(curr[f] ?? 0), 0) / N;
    const variance = data.reduce((acc, curr) => acc + Math.pow(Number(curr[f] ?? 0) - mean, 2), 0) / N;
    standardDeviations[f] = Math.sqrt(variance);
  });

  const standardizedCoeffs: Record<string, number> = {};
  let totalAbsStdCoeff = 0;
  features.forEach((f) => {
    standardizedCoeffs[f] = Math.abs(coefficients[f] * (standardDeviations[f] || 1));
    totalAbsStdCoeff += standardizedCoeffs[f];
  });

  const featureImportance: Record<string, number> = {};
  features.forEach((f) => {
    featureImportance[f] = totalAbsStdCoeff === 0 ? 1 / M : standardizedCoeffs[f] / totalAbsStdCoeff;
  });

  // Calculate Pearson correlation matrix for all numeric columns in features + target
  const allCols = [...features, target];
  const correlationMatrix: Record<string, Record<string, number>> = {};

  allCols.forEach((colA) => {
    correlationMatrix[colA] = {};
    const avgA = data.reduce((sum, d) => sum + Number(d[colA] ?? 0), 0) / N;
    const stdDevA = Math.sqrt(
      data.reduce((sum, d) => sum + Math.pow(Number(d[colA] ?? 0) - avgA, 2), 0) / N
    );

    allCols.forEach((colB) => {
      const avgB = data.reduce((sum, d) => sum + Number(d[colB] ?? 0), 0) / N;
      const stdDevB = Math.sqrt(
        data.reduce((sum, d) => sum + Math.pow(Number(d[colB] ?? 0) - avgB, 2), 0) / N
      );

      if (stdDevA === 0 || stdDevB === 0) {
        correlationMatrix[colA][colB] = colA === colB ? 1 : 0;
        return;
      }

      let covariance = 0;
      for (let i = 0; i < N; i++) {
        covariance += (Number(data[i][colA] ?? 0) - avgA) * (Number(data[i][colB] ?? 0) - avgB);
      }
      covariance /= N;

      correlationMatrix[colA][colB] = covariance / (stdDevA * stdDevB);
    });
  });

  return {
    intercept,
    coefficients,
    rSquared,
    adjustedRSquared,
    predictions,
    residuals,
    meanSquaredError,
    featureImportance,
    pearsonCorrelation: correlationMatrix,
  };
}

/**
 * Perform Pearson correlation helper
 */
export function getPearsonCorrelation(x: number[], y: number[]): number {
  const n = x.length;
  if (n === 0 || n !== y.length) return 0;
  const meanX = x.reduce((acc, curr) => acc + curr, 0) / n;
  const meanY = y.reduce((acc, curr) => acc + curr, 0) / n;

  let num = 0;
  let denX = 0;
  let denY = 0;

  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }

  if (denX === 0 || denY === 0) return 0;
  return num / Math.sqrt(denX * denY);
}
