import React, { useState, useRef } from "react";
import { ModelStats } from "../types";
import { Database, Plus, Trash2, FileUp, Sparkles, AlertCircle, RotateCcw } from "lucide-react";

interface DataGridAndModelsProps {
  data: Record<string, any>[];
  stats: ModelStats;
  onDataChange: (newData: Record<string, any>[]) => void;
  onMetaConfigChange: (features: string[], target: string) => void;
  onResetToDefault: () => void;
}

export default function DataGridAndModels({
  data,
  stats,
  onDataChange,
  onMetaConfigChange,
  onResetToDefault,
}: DataGridAndModelsProps) {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const rowsPerPage = 8;
  const fileInputRef = useRef<HTMLInputElement>(null);

  // States for new observations form
  const [newRow, setNewRow] = useState<Record<string, string>>({
    TV: "",
    Radio: "",
    Newspaper: "",
    Sales: "",
  });

  const [formError, setFormError] = useState<string>("");

  // Determine all available numeric columns in data for meta configurations
  const availableColumns = data.length > 0 ? Object.keys(data[0]).filter((k) => k !== "id") : [];

  // Pagination bounds
  const totalPages = Math.ceil(data.length / rowsPerPage);
  const visibleRows = data.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  // Handle adding manually input rows
  const handleAddRowSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    // Read headers dynamically
    const headers = stats.features.concat([stats.target]);
    const parsedRow: Record<string, number> = {};
    
    for (const h of headers) {
      const inputStr = newRow[h] ?? "";
      const val = parseFloat(inputStr);
      if (isNaN(val)) {
        setFormError(`Please provide a valid numeric number for ${h}.`);
        return;
      }
      parsedRow[h] = val;
    }

    // Assign a unique ID
    const maxId = data.reduce((max, r) => Math.max(max, Number(r.id ?? 1)), 0);
    const completedRow = { id: maxId + 1, ...parsedRow };

    onDataChange([completedRow, ...data]);
    
    // Clear inputs
    const clearedInput: Record<string, string> = {};
    headers.forEach((h) => {
      clearedInput[h] = "";
    });
    setNewRow(clearedInput);
  };

  // Handle deleting row
  const handleDeleteRow = (id: number) => {
    onDataChange(data.filter((r) => r.id !== id));
  };

  // CSV Reader
  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) return;

        const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
        if (lines.length <= 1) {
          alert("CSV is empty or missing data rows.");
          return;
        }

        // Parse header row
        const headers = lines[0].split(",").map((h) => h.trim().replace(/^["']|["']$/g, ""));
        const rows: Record<string, any>[] = [];

        for (let i = 1; i < lines.length; i++) {
          const cells = lines[i].split(",").map((c) => c.trim());
          if (cells.length < headers.length) continue;

          const rowObj: Record<string, any> = { id: i };
          let isValidRow = true;
          
          headers.forEach((h, colIndex) => {
            const rawVal = cells[colIndex];
            const numVal = parseFloat(rawVal);
            // Ignore columns with high noise strings, keep numeric
            rowObj[h] = isNaN(numVal) ? rawVal : numVal;
          });

          rows.push(rowObj);
        }

        if (rows.length === 0) {
          alert("Unable to parse any proper aligned numerical rows from the uploaded CSV.");
          return;
        }

        // Determine potential numerical columns automatically for starting model setup
        const firstRow = rows[0];
        const numericCols = Object.keys(firstRow).filter(
          (k) => k !== "id" && typeof firstRow[k] === "number"
        );

        if (numericCols.length < 2) {
          alert("The CSV should have at least 2 numerical columns (feature + target).");
          return;
        }

        // Auto config: make last column target, others features
        const targetCandidate = numericCols[numericCols.length - 1];
        const featuresCandidate = numericCols.slice(0, -1);

        onDataChange(rows);
        onMetaConfigChange(featuresCandidate, targetCandidate);
        setCurrentPage(1);

        // Reset file input target
        if (fileInputRef.current) fileInputRef.current.value = "";
      } catch (err) {
        console.error(err);
        alert("Encountered an error while reading the file. Make sure it is formatted as comma-separated values.");
      }
    };
    reader.readAsText(file);
  };

  const handleFeatureToggle = (featureName: string) => {
    if (stats.features.includes(featureName)) {
      if (stats.features.length === 1) return; // Must have at least 1 feature
      onMetaConfigChange(
        stats.features.filter((f) => f !== featureName),
        stats.target
      );
    } else {
      onMetaConfigChange([...stats.features, featureName], stats.target);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="dataset-models-card">
      {/* Model Configurations */}
      <div className="lg:col-span-4 bg-slate-900 border border-slate-800/80 p-5 rounded-2xl shadow-xl flex flex-col justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            <h3 className="text-base font-semibold text-slate-200 font-sans">Model Parameters Definition</h3>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Specify which metrics are treated as Independent Variable predictors vs Dependent Target. You can apply this OLS solver on the default dataset or any customized upload.
          </p>

          {/* Target column selector */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">
              Target Prediction Variable (Y)
            </label>
            <select
              value={stats.target}
              onChange={(e) => {
                const targetVal = e.target.value;
                const featuresVal = stats.features.filter((f) => f !== targetVal);
                onMetaConfigChange(featuresVal, targetVal);
              }}
              className="w-full text-xs bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 font-mono"
            >
              {availableColumns.map((col) => (
                <option key={`target-opt-${col}`} value={col}>
                  {col} (Target)
                </option>
              ))}
            </select>
          </div>

          {/* Feature toggles */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">
              Selected Predictors (Independent X)
            </label>
            <div className="space-y-2 max-h-44 overflow-y-auto scrollbar-thin">
              {availableColumns
                .filter((col) => col !== stats.target)
                .map((col) => {
                  const isChecked = stats.features.includes(col);
                  return (
                    <label
                      key={`chk-${col}`}
                      className={`flex items-center justify-between p-2.5 rounded-lg border text-xs cursor-pointer transition-all ${
                        isChecked
                          ? "bg-indigo-950/20 border-indigo-500/30 text-indigo-300 font-medium"
                          : "bg-slate-950 border-slate-800/60 text-slate-400 hover:text-slate-300"
                      }`}
                    >
                      <span className="font-mono">{col}</span>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleFeatureToggle(col)}
                        className="rounded border-slate-800 text-indigo-600 focus:ring-indigo-500"
                      />
                    </label>
                  );
                })}
            </div>
          </div>
        </div>

        <div className="mt-8 pt-4 border-t border-slate-800/80 flex gap-2">
          <button
            onClick={onResetToDefault}
            className="flex-1 py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-300 rounded-xl text-xs font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Dataset
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileUp className="w-3.5 h-3.5" />
            Upload CSV
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleCSVUpload}
            accept=".csv"
            className="hidden"
          />
        </div>
      </div>

      {/* Paginated data sheet & Row Insertion form */}
      <div className="lg:col-span-8 bg-slate-900 border border-slate-800/80 p-5 rounded-2xl shadow-xl flex flex-col justify-between">
        <div>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-5">
            <div className="flex items-center gap-2">
              <Database className="w-5 h-5 text-indigo-400" />
              <h3 className="text-base font-semibold text-slate-200">Historical Observation Sheet</h3>
            </div>
            <span className="text-xxs font-mono px-2.5 py-1 bg-slate-950 border border-slate-800/80 text-indigo-400 rounded-lg">
              {data.length} Total Observational Rows
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-widest font-mono text-xxs">
                  <th className="py-2.5 px-3">ID</th>
                  {stats.features.concat([stats.target]).map((h) => (
                    <th key={`th-${h}`} className="py-2.5 px-3">
                      {h}
                    </th>
                  ))}
                  <th className="py-2.5 px-3 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono text-xs">
                {visibleRows.map((row, index) => (
                  <tr key={`row-${row.id}-${index}`} className="hover:bg-slate-950/40 text-slate-300">
                    <td className="py-2 px-3 text-slate-500">{row.id}</td>
                    {stats.features.concat([stats.target]).map((h) => (
                      <td key={`td-${row.id}-${h}`} className="py-2 px-3">
                        {typeof row[h] === "number" ? Number(row[h]).toFixed(1) : row[h]}
                      </td>
                    ))}
                    <td className="py-2 px-3 text-right">
                      <button
                        onClick={() => handleDeleteRow(row.id)}
                        className="p-1 text-slate-500 hover:text-rose-400 rounded hover:bg-rose-950/20 transition-all cursor-pointer inline-block"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}

                {visibleRows.length === 0 && (
                  <tr>
                    <td
                      colSpan={stats.features.length + 3}
                      className="text-center py-8 text-slate-500 font-mono"
                    >
                      Empty dataset of observations. Upload CSV to begin.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Form to insert row */}
        <div className="mt-6 border-t border-slate-800/80 pt-5 space-y-4">
          <form onSubmit={handleAddRowSubmit} className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-end">
            {stats.features.concat([stats.target]).slice(0, 4).map((h) => (
              <div key={`input-field-${h}`} className="space-y-1">
                <span className="text-xxs text-slate-500 font-mono uppercase truncate block">
                  {h} val
                </span>
                <input
                  type="number"
                  step="any"
                  value={newRow[h] ?? ""}
                  placeholder="e.g. 20.5"
                  onChange={(e) => setNewRow({ ...newRow, [h]: e.target.value })}
                  className="w-full text-xs font-mono bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-200"
                />
              </div>
            ))}
            <button
              type="submit"
              className="sm:col-span-1 leading-none py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer shadow border border-indigo-500/20"
              id="btn-add-observation"
            >
              <Plus className="w-4 h-4 cursor-pointer" />
              Add Row
            </button>
          </form>

          {formError && (
            <div className="flex items-center gap-1.5 text-xs text-rose-400 bg-rose-950/25 border border-rose-500/20 p-2.5 rounded-lg font-mono">
              <AlertCircle className="w-4 h-4" />
              {formError}
            </div>
          )}

          {/* Pagination nav */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center text-xs font-mono pt-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 bg-slate-950 border border-slate-800 rounded text-slate-400 disabled:opacity-30 hover:text-slate-200"
              >
                Previous
              </button>
              <span className="text-slate-400">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 bg-slate-950 border border-slate-800 rounded text-slate-400 disabled:opacity-30 hover:text-slate-200"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
