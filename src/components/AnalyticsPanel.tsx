import React, { useState } from "react";
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Cell,
  Line,
  LineChart,
  ComposedChart,
} from "recharts";
import { ModelStats } from "../types";
import { TrendingUp, Percent, Award, AlertTriangle, Eye } from "lucide-react";

interface AnalyticsPanelProps {
  data: Record<string, any>[];
  stats: ModelStats;
}

export default function AnalyticsPanel({ data, stats }: AnalyticsPanelProps) {
  const [selectedFeature, setSelectedFeature] = useState<string>("TV");

  // Format correlation matrix neatly
  const corr = stats.featureImportance; // we calculated correlation heatmap in stats.pearsonCorrelation
  const correlations = stats.pearsonCorrelation || {};

  // Find min and max for scaling
  const xValues = data.map((d) => Number(d[selectedFeature] ?? 0));
  const yValues = data.map((d) => Number(d[stats.target] ?? 0));
  const minX = Math.max(0, Math.min(...xValues) - 10);
  const maxX = Math.max(...xValues) + 10;
  const minY = Math.max(0, Math.min(...yValues) - 2);
  const maxY = Math.max(...yValues) + 2;

  // Process data for scatter plot + linear regression line
  // We will generate 2 boundary points on the regression line to draw it nicely
  const coeff = stats.coefficients[selectedFeature] ?? 0;
  
  // To draw a simple line in ComposedChart or Scatter, let's make helper coordinates
  // representing Y = Intercept + Coeff * X, assuming other features are held at their mean
  const otherFeatures = stats.features.filter((f) => f !== selectedFeature);
  const otherFeaturesMeanSum = otherFeatures.reduce((sum, f) => {
    const mean = data.reduce((acc, curr) => acc + Number(curr[f] ?? 0), 0) / data.length;
    return sum + mean * (stats.coefficients[f] ?? 0);
  }, 0);

  const getPredictedYForX = (xVal: number) => {
    return stats.intercept + coeff * xVal + otherFeaturesMeanSum;
  };

  const scatterAndLineData = data.map((d) => {
    const xVal = Number(d[selectedFeature] ?? 0);
    const yVal = Number(d[stats.target] ?? 0);
    return {
      x: xVal,
      y: yVal,
      fitY: Number(getPredictedYForX(xVal).toFixed(2)),
    };
  });

  // Sort scatter line data by x so it draws standard straight line in Recharts ComposedChart
  const fitLineData = [
    { x: minX, fitY: Number(getPredictedYForX(minX).toFixed(2)) },
    { x: maxX, fitY: Number(getPredictedYForX(maxX).toFixed(2)) },
  ];

  // Process correlation dataset for grid display
  const allColumns = [...stats.features, stats.target];

  // Residual Plot Data
  // Residual = Actual - Predicted
  const residualData = data.map((d, index) => {
    let pred = stats.intercept;
    stats.features.forEach((f) => {
      pred += Number(d[f] ?? 0) * (stats.coefficients[f] ?? 0);
    });
    const actual = Number(d[stats.target]);
    const error = actual - pred;
    return {
      predicted: Number(pred.toFixed(2)),
      residual: Number(error.toFixed(2)),
    };
  });

  // Feature badge colors
  const getFeatureColorClass = (f: string) => {
    if (f === "TV") return "text-cyan-400 bg-cyan-950/40 border-cyan-500/30";
    if (f === "Radio") return "text-rose-400 bg-rose-950/40 border-rose-500/30";
    if (f === "Newspaper") return "text-amber-400 bg-amber-950/40 border-amber-500/30";
    return "text-indigo-400 bg-indigo-950/40 border-indigo-500/30";
  };

  const getFeatureDotColor = (f: string) => {
    if (f === "TV") return "#22d3ee"; // cyan-400
    if (f === "Radio") return "#f43f5e"; // rose-500
    if (f === "Newspaper") return "#fbbf24"; // amber-400
    return "#818cf8";
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="analytics-panel">
      {/* Quick Stats overview cards */}
      <div className="lg:col-span-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700/60 transition-all shadow-lg" id="stat-r2">
          <div className="flex justify-between items-start">
            <span className="text-xs text-slate-400 font-medium tracking-wider uppercase">R² (R-Squared)</span>
            <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
              <Percent className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold font-mono text-emerald-400">{(stats.rSquared * 100).toFixed(1)}%</span>
            <p className="text-xxs text-slate-400 mt-1">Variance explained by TV, Radio & News</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700/60 transition-all shadow-lg" id="stat-adj-r2">
          <div className="flex justify-between items-start">
            <span className="text-xs text-slate-400 font-medium tracking-wider uppercase">Adjusted R²</span>
            <span className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold font-mono text-cyan-400">{(stats.adjustedRSquared * 100).toFixed(1)}%</span>
            <p className="text-xxs text-slate-400 mt-1">Penalized for multiple channel variables</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700/60 transition-all shadow-lg" id="stat-mse">
          <div className="flex justify-between items-start">
            <span className="text-xs text-slate-400 font-medium tracking-wider uppercase">Mean Squared Error (MSE)</span>
            <span className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold font-mono text-rose-400">{stats.meanSquaredError.toFixed(3)}</span>
            <p className="text-xxs text-slate-400 mt-1">Average squared prediction mismatch</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700/60 transition-all shadow-lg" id="stat-rmse">
          <div className="flex justify-between items-start">
            <span className="text-xs text-slate-400 font-medium tracking-wider uppercase">Model Std Error (RMSE)</span>
            <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold font-mono text-amber-400">{Math.sqrt(stats.meanSquaredError).toFixed(3)}</span>
            <p className="text-xxs text-slate-400 mt-1">Normal error bound (± thousands of units)</p>
          </div>
        </div>
      </div>

      {/* Main Scatter Plot with Regression Lines */}
      <div className="lg:col-span-8 bg-slate-900 border border-slate-800/80 p-6 rounded-2xl shadow-xl flex flex-col" id="scatter-plot-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-base font-semibold text-slate-200">Advertising Expenditures vs. Sales</h3>
            <p className="text-xs text-slate-400 mt-0.5">Visualize regression line and data dispersion for selected budget channel</p>
          </div>
          <div className="flex gap-2 p-1 bg-slate-950 rounded-xl border border-slate-800/80">
            {stats.features.map((feature) => (
              <button
                key={feature}
                onClick={() => setSelectedFeature(feature)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  selectedFeature === feature
                    ? "bg-slate-800 text-slate-100 shadow"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                id={`btn-feature-${feature}`}
              >
                {feature}
              </button>
            ))}
          </div>
        </div>

        <div className="h-80 w-full relative">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              margin={{ top: 10, right: 10, bottom: 20, left: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
              <XAxis
                type="number"
                dataKey="x"
                domain={[minX, maxX]}
                stroke="#64748b"
                tick={{ fill: "#64748b", fontSize: 11 }}
                name={`${selectedFeature} Budget`}
                unit="k$"
              />
              <YAxis
                type="number"
                dataKey="y"
                domain={[minY, maxY]}
                stroke="#64748b"
                tick={{ fill: "#64748b", fontSize: 11 }}
                name="Sales"
                unit="k units"
              />
              <Tooltip
                cursor={{ strokeDasharray: "3 3", stroke: "#e2e8f0", opacity: 0.2 }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const scatterPt = payload.find((p) => p.name === "Actual Points");
                    const fitPt = payload.find((p) => p.name === "OLS Fit Line");
                    const xVal = scatterPt ? scatterPt.payload.x : (fitPt ? fitPt.payload.x : 0);
                    return (
                      <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl shadow-2xl text-xs space-y-1">
                        <p className="text-slate-400 font-medium">Scenario</p>
                        <p className="text-slate-200 font-mono">
                          {selectedFeature}: <span className="text-slate-100 font-bold">{xVal}k$</span>
                        </p>
                        {scatterPt && (
                          <p className="text-slate-200 font-mono">
                            Actual Sales: <span className="text-slate-100 font-bold">{scatterPt.payload.y}k units</span>
                          </p>
                        )}
                        <p className="text-emerald-400 font-mono">
                          Predicted Sales: <span className="font-bold">{getPredictedYForX(xVal).toFixed(2)}k units</span>
                        </p>
                        <p className="text-xxs text-slate-500 italic mt-1">(Holds other variables at historical averages)</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Scatter
                name="Actual Points"
                data={scatterAndLineData}
                fill={getFeatureDotColor(selectedFeature)}
                opacity={0.7}
              />
              <Line
                name="OLS Fit Line"
                data={fitLineData}
                dataKey="fitY"
                stroke="#10b981"
                strokeWidth={2}
                dot={false}
                activeDot={false}
                connectNulls
              />
              <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: "11px", color: "#64748b" }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 p-4 rounded-xl bg-slate-950 border border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-300">Statistical Coefficient (b₁):</span>
            <span className={`px-2 py-0.5 rounded border text-mono font-mono text-xs ${getFeatureColorClass(selectedFeature)}`}>
              {(stats.coefficients[selectedFeature] ?? 0).toFixed(4)}
            </span>
          </div>
          <p className="text-slate-400 leading-relaxed text-xxs sm:text-xs">
            Every additional <strong className="text-slate-200">$1,000</strong> invested directly in <strong className="text-slate-200">{selectedFeature}</strong> advertising is modeled to yield <strong className="text-emerald-400">{((stats.coefficients[selectedFeature] ?? 0) * 1000).toFixed(0)} additional material sales units</strong>, assuming all other platforms remain static.
          </p>
        </div>
      </div>

      {/* Correlation Matrix / Feature Importances heatmap */}
      <div className="lg:col-span-4 flex flex-col gap-6" id="correlation-and-importance">
        {/* Relative importance chart */}
        <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl shadow-xl flex-1 flex flex-col">
          <h4 className="text-sm font-semibold text-slate-200 mb-1">Normalized Feature Importance</h4>
          <p className="text-xxs text-slate-400 mb-4">Relative predictive contribution adjusted for unit scales (β × standard deviation)</p>
          
          <div className="space-y-4 flex-1 flex flex-col justify-center">
            {stats.features.map((f) => {
              const importancePercent = (stats.featureImportance[f] ?? 0) * 100;
              const barColor = f === "TV" ? "bg-cyan-500" : (f === "Radio" ? "bg-rose-500" : "bg-amber-500");
              const dotColor = f === "TV" ? "bg-cyan-400" : (f === "Radio" ? "bg-rose-400" : "bg-amber-400");
              return (
                <div key={f} className="space-y-1" id={`importance-${f}`}>
                  <div className="flex justify-between items-center text-xs">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${dotColor}`}></span>
                      <span className="font-medium text-slate-300">{f}</span>
                    </div>
                    <span className="font-mono text-slate-400">{importancePercent.toFixed(1)}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className={`h-full rounded-full ${barColor} transition-all duration-500`}
                      style={{ width: `${importancePercent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Dynamic correlation heatmap */}
        <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl shadow-xl flex-1 flex flex-col">
          <h4 className="text-sm font-semibold text-slate-200 mb-1">Pearson Correlation Matrix (r)</h4>
          <p className="text-xxs text-slate-400 mb-4">Quantifies linear association. Values near 1 mean high strong positive correlation.</p>
          
          <div className="grid grid-cols-4 gap-1.5 text-center flex-1">
            {/* Headers row */}
            <div className="text-xxs text-slate-500 font-semibold truncate flex items-center justify-center"></div>
            {allColumns.map((col) => (
              <div key={`head-${col}`} className="text-xxs text-slate-400 font-mono font-bold truncate flex items-center justify-center">
                {col}
              </div>
            ))}

            {/* Grid rows */}
            {allColumns.map((rowName) => (
              <React.Fragment key={`row-${rowName}`}>
                <div className="text-xxs text-slate-400 font-semibold text-right truncate flex items-center justify-end pr-1.5 font-mono">
                  {rowName}
                </div>
                {allColumns.map((colName) => {
                  const val = correlations[rowName]?.[colName] ?? 0;
                  
                  // Style gradient color based on correlation intensity
                  let bgClass = "bg-slate-950 text-slate-500";
                  let borderClass = "border-slate-800/30";
                  if (val > 0.7) {
                    bgClass = "bg-emerald-950/80 text-emerald-300 font-bold";
                    borderClass = "border-emerald-500/20";
                  } else if (val > 0.4) {
                    bgClass = "bg-emerald-900/40 text-emerald-400";
                    borderClass = "border-emerald-500/10";
                  } else if (val > 0.1) {
                    bgClass = "bg-slate-900 text-slate-300";
                  } else if (val < -0.1) {
                    bgClass = "bg-rose-950/40 text-rose-400";
                  }

                  return (
                    <div
                      key={`cell-${rowName}-${colName}`}
                      className={`h-9 border text-xs font-mono rounded flex flex-col items-center justify-center transition-all group relative cursor-default ${bgClass} ${borderClass}`}
                      title={`${rowName} vs ${colName}: r = ${val.toFixed(3)}`}
                    >
                      <span className="font-semibold">{val.toFixed(2)}</span>
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Residual Plot / Homoscedasticity check */}
      <div className="lg:col-span-12 bg-slate-900 border border-slate-800/80 p-6 rounded-2xl shadow-xl flex flex-col" id="residual-plot-card">
        <div>
          <h3 className="text-sm font-semibold text-slate-200">Statistical Residual Error Analysis</h3>
          <p className="text-xs text-slate-400 mt-0.5">Residuals (Actual - Predicted) vs. Predicted values. A random scattering confirms standard Linear Regression assumptions hold true.</p>
        </div>

        <div className="h-52 w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
              <XAxis
                type="number"
                dataKey="predicted"
                stroke="#64748b"
                tick={{ fill: "#64748b", fontSize: 10 }}
                name="Predicted Sales"
                unit="k"
              />
              <YAxis
                type="number"
                dataKey="residual"
                stroke="#64748b"
                tick={{ fill: "#64748b", fontSize: 10 }}
                name="Residual Error"
                unit="k"
              />
              <Tooltip
                cursor={{ strokeDasharray: "3 3", stroke: "#e2e8f0", opacity: 0.2 }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const row = payload[0].payload;
                    return (
                      <div className="bg-slate-950 border border-slate-800 p-2.5 rounded-xl shadow-2xl text-xs space-y-1">
                        <p className="text-slate-400 font-medium font-mono">Predicted: {row.predicted}k units</p>
                        <p className={`font-mono font-bold ${row.residual >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                          Residual Error: {row.residual > 0 ? `+${row.residual}` : row.residual}k units
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <ReferenceLine y={0} stroke="#f43f5e" strokeWidth={1.5} strokeDasharray="3 3" />
              <Scatter name="Residuals" data={residualData} fill="#94a3b8" opacity={0.5} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
