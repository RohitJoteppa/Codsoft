import React, { useState, useEffect } from "react";
import { ModelStats } from "../types";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Zap, HelpCircle, RefreshCcw, Landmark } from "lucide-react";

interface OptimizationTabProps {
  stats: ModelStats;
  currentScenarios: Record<string, number>;
  onApplyOptimization: (optimizedBudgets: Record<string, number>) => void;
}

export default function OptimizationTab({
  stats,
  currentScenarios,
  onApplyOptimization,
}: OptimizationTabProps) {
  const [totalBudget, setTotalBudget] = useState<number>(50.0); // thousands ($)
  
  // Bounds for allocator constraints
  const [bounds, setBounds] = useState({
    minTV: 5.0,
    maxTV: 200.0,
    minRadio: 2.0,
    maxRadio: 50.0,
    minNewspaper: 0.0,
    maxNewspaper: 40.0,
  });

  const [allocation, setAllocation] = useState<{
    currentSales: number;
    optimizedSales: number;
    improvementPercent: number;
    currentAlloc: Record<string, number>;
    optimizedAlloc: Record<string, number>;
  } | null>(null);

  // Run the Optimization Solver
  const solveOptimization = () => {
    // 1) Initialize baseline allocations to their minimum constraints
    const optimizedAlloc: Record<string, number> = {
      TV: bounds.minTV,
      Radio: bounds.minRadio,
      Newspaper: bounds.minNewspaper,
    };

    const minSum = bounds.minTV + bounds.minRadio + bounds.minNewspaper;
    let remaining = Math.max(0, totalBudget - minSum);

    // 2) Sort features by coefficient (marginal return rate) descending
    // We want to spend budget where we get the absolute highest return!
    const channelRank = stats.features
      .map((f) => ({
        name: f,
        coef: stats.coefficients[f] ?? 0,
        max: f === "TV" ? bounds.maxTV : (f === "Radio" ? bounds.maxRadio : bounds.maxNewspaper),
        min: f === "TV" ? bounds.minTV : (f === "Radio" ? bounds.minRadio : bounds.minNewspaper),
      }))
      .sort((a, b) => b.coef - a.coef); // Highest coefficient first

    // 3) Greedily allocate remaining budget to the highest impact channels first
    channelRank.forEach((channel) => {
      const currentVal = optimizedAlloc[channel.name];
      const spaceLeft = Math.max(0, channel.max - currentVal);
      const allocated = Math.min(spaceLeft, remaining);
      optimizedAlloc[channel.name] = Number((currentVal + allocated).toFixed(1));
      remaining -= allocated;
    });

    // 4) Compute current sales pred (based on current scenarios)
    let currentSales = stats.intercept;
    stats.features.forEach((f) => {
      currentSales += (currentScenarios[f] ?? 0) * (stats.coefficients[f] ?? 0);
    });
    currentSales = Math.max(0, currentSales);

    // 5) Compute optimized sales pred
    let optimizedSales = stats.intercept;
    stats.features.forEach((f) => {
      optimizedSales += (optimizedAlloc[f] ?? 0) * (stats.coefficients[f] ?? 0);
    });
    optimizedSales = Math.max(0, optimizedSales);

    // Calc improvement metric
    const improvementPercent =
      currentSales === 0 ? 0 : ((optimizedSales - currentSales) / currentSales) * 100;

    setAllocation({
      currentSales,
      optimizedSales,
      improvementPercent,
      currentAlloc: { ...currentScenarios },
      optimizedAlloc,
    });
  };

  useEffect(() => {
    solveOptimization();
  }, [totalBudget, bounds, currentScenarios, stats]);

  // Sync total budget with current spend or standard preset initially
  useEffect(() => {
    const currentSum = stats.features.reduce((sum, f) => sum + (currentScenarios[f] ?? 0), 0);
    if (currentSum > 0) {
      setTotalBudget(Math.round(currentSum * 10) / 10);
    }
  }, [currentScenarios]);

  if (!allocation) {
    return null;
  }

  // Prep Recharts data
  const chartData = stats.features.map((f) => ({
    name: f,
    Current: allocation.currentAlloc[f] ?? 0,
    Optimized: allocation.optimizedAlloc[f] ?? 0,
  }));

  const handleApply = () => {
    onApplyOptimization(allocation.optimizedAlloc);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="optimization-container">
      {/* Configuration column */}
      <div className="lg:col-span-5 bg-slate-900 border border-slate-800/80 p-6 rounded-2xl shadow-xl flex flex-col justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-indigo-400" />
            <h3 className="text-base font-semibold text-slate-200">Budget Constraint Setup</h3>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            The optimization solver runs a bounded Linear Programming algorithm to determine how to divide your total budget to generate the absolute highest expected product sales.
          </p>

          {/* Total budget input */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 space-y-3">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">
                Max Total Expenditures Ceiling
              </label>
              <span className="font-mono text-sm font-bold text-slate-100">
                ${(totalBudget * 1000).toLocaleString()}
              </span>
            </div>
            <input
              type="range"
              min="10"
              max="400"
              step="5"
              value={totalBudget}
              onChange={(e) => setTotalBudget(parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-900 accent-indigo-500 rounded-lg appearance-none cursor-pointer border border-slate-800"
            />
            <div className="flex justify-between text-xxs text-slate-500 font-mono">
              <span>$10,000</span>
              <span>$200,000</span>
              <span>$400,000</span>
            </div>
          </div>

          {/* Allocation bounds setup */}
          <div className="space-y-4">
            <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-widest">
              Individual Strategy Bounds (Margins)
            </h4>
            
            {stats.features.map((f) => {
              const minVal = bounds[`min${f}` as keyof typeof bounds] ?? 0;
              const maxVal = bounds[`max${f}` as keyof typeof bounds] ?? 0;
              const globalMax = f === "TV" ? 300 : (f === "Radio" ? 60 : 80);

              return (
                <div key={f} className="grid grid-cols-2 gap-4 bg-slate-950/40 p-3 rounded-xl border border-slate-900 border-dashed">
                  <div className="space-y-1">
                    <span className="text-xxs text-slate-400 font-medium">{f} Min Baseline ($k)</span>
                    <input
                      type="number"
                      min="0"
                      max={Math.min(maxVal, globalMax)}
                      value={minVal}
                      onChange={(e) =>
                        setBounds({
                          ...bounds,
                          [`min${f}`]: Math.max(0, parseFloat(e.target.value) || 0),
                        })
                      }
                      className="w-full text-xs font-mono bg-slate-950 border border-slate-800 rounded p-1 text-slate-200"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-xxs text-slate-400 font-medium">{f} Cap Limit ($k)</span>
                    <input
                      type="number"
                      min={minVal}
                      max={globalMax}
                      value={maxVal}
                      onChange={(e) =>
                        setBounds({
                          ...bounds,
                          [`max${f}`]: Math.max(minVal, parseFloat(e.target.value) || 0),
                        })
                      }
                      className="w-full text-xs font-mono bg-slate-950 border border-slate-800 rounded p-1 text-slate-200"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <button
          onClick={handleApply}
          className="mt-6 w-full py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white rounded-xl text-xs font-semibold shadow-lg transition-all flex items-center justify-center gap-2 border border-indigo-500/30 cursor-pointer"
          id="btn-apply-opt"
        >
          <RefreshCcw className="w-4 h-4" />
          Apply Optimized Allocation to Simulator
        </button>
      </div>

      {/* Allocation Comparison & Results columns */}
      <div className="lg:col-span-7 flex flex-col gap-6" id="optimization-charts">
        {/* Results Overview */}
        <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl shadow-xl grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-slate-950/65 p-4 rounded-xl border border-slate-800/50 flex flex-col justify-between">
            <span className="text-xxs text-slate-400 uppercase tracking-wider font-semibold">Current Sales Forecast</span>
            <div className="mt-2">
              <span className="text-2xl font-bold font-mono text-slate-300">
                {allocation.currentSales.toFixed(2)}k
              </span>
              <p className="text-xxs text-slate-500 mt-0.5">Based on custom slider inputs</p>
            </div>
          </div>

          <div className="bg-emerald-950/20 p-4 rounded-xl border border-emerald-500/20 flex flex-col justify-between">
            <span className="text-xxs text-emerald-400 uppercase tracking-wider font-semibold">Optimized Forecast</span>
            <div className="mt-2">
              <span className="text-2xl font-bold font-mono text-emerald-400">
                {allocation.optimizedSales.toFixed(2)}k
              </span>
              <p className="text-xxs text-emerald-500/70 mt-0.5">Max possible mathematical limit</p>
            </div>
          </div>

          <div className="bg-indigo-950/20 p-4 rounded-xl border border-indigo-500/20 flex flex-col justify-between sm:col-span-1">
            <span className="text-xxs text-indigo-400 uppercase tracking-wider font-semibold">Calculated Lift</span>
            <div className="mt-2">
              <span className="text-2xl font-bold font-mono text-indigo-300">
                +{allocation.improvementPercent.toFixed(1)}%
              </span>
              <p className="text-xxs text-indigo-500/70 mt-0.5">Net efficiency enhancement</p>
            </div>
          </div>
        </div>

        {/* Comparison Chart */}
        <div className="bg-slate-900 border border-slate-800/80 p-6 rounded-2xl shadow-xl flex-1 flex flex-col">
          <h4 className="text-sm font-semibold text-slate-200 mb-1">Budget Allocation Comparison (k$)</h4>
          <p className="text-xxs text-slate-400 mb-6">Compare where your money is currently spent vs where the ML solver recommends assigning it</p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                <XAxis dataKey="name" stroke="#64748b" tick={{ fill: "#64748b", fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fill: "#64748b", fontSize: 11 }} unit="k" />
                <Tooltip
                  cursor={{ fill: "#1e293b", opacity: 0.15 }}
                  contentStyle={{ backgroundColor: "#020617", borderColor: "#1e293b" }}
                  itemStyle={{ fontSize: "12px", color: "#f1f5f9" }}
                  labelStyle={{ fontSize: "11px", color: "#94a3b8", fontWeight: "bold" }}
                />
                <Legend iconSize={10} wrapperStyle={{ fontSize: "11px" }} />
                <Bar dataKey="Current" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Optimized" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
