// Import React hooks for dashboard data loading, refresh state, and derived display values.
import React, { useCallback, useEffect, useMemo, useState } from "react";
// Import router navigation for protected-page redirects and existing dashboard destinations.
import { useNavigate } from "react-router-dom";
// Import JWT decoding to preserve the current authenticated user's personalized greeting.
import { jwtDecode } from "jwt-decode";
// Import the icons used for metrics, navigation actions, service status, and activity.
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  Bot,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FilePlus2,
  FileSearch,
  RefreshCw,
  ShieldCheck,
  Upload,
} from "lucide-react";
// Import the existing sidebar so redesign work preserves established app navigation.
import Sidebar from "../../components/Sidebar";
// Import the current theme so the page remains consistent with the user's theme setting.
import { useTheme } from "../../context/ThemeContext";

// Keep dashboard requests on the existing configurable Express API address.
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

// Format genuine database timestamps for compact activity labels and full-date tooltips.
const formatTimestamp = (value) => {
  // Return an explicit unavailable label when a record has no timestamp.
  if (!value) return { relative: "Time unavailable", absolute: "Timestamp unavailable" };

  // Validate incoming values before calculating elapsed time or formatting a date.
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { relative: "Time unavailable", absolute: "Timestamp unavailable" };
  }

  // Produce a readable relative time from the real stored analysis timestamp.
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  let relative = "Just now";
  if (elapsedSeconds >= 60 && elapsedSeconds < 3600) relative = `${Math.floor(elapsedSeconds / 60)}m ago`;
  if (elapsedSeconds >= 3600 && elapsedSeconds < 86400) relative = `${Math.floor(elapsedSeconds / 3600)}h ago`;
  if (elapsedSeconds >= 86400) relative = `${Math.floor(elapsedSeconds / 86400)}d ago`;

  // Keep the exact local date and time available to users through a tooltip.
  return { relative, absolute: date.toLocaleString() };
};

// Render a reusable metric tile without unsupported change percentages or simulated values.
// Tell the JSX-aware intent to the base lint rule, which does not count component tags as variable reads.
// eslint-disable-next-line no-unused-vars
function MetricCard({ label, value, detail, icon: Icon, accent, loading }) {
  // Use a shared visual structure for all real dashboard summary values.
  return (
    <article
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-300 dark:border-slate-800 dark:bg-slate-950/70 dark:hover:border-cyan-900"
    >
      {/* Pair each label with a colored icon while the value is loading or ready. */}
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
            {loading ? <span className="inline-block h-8 w-20 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /> : value}
          </p>
        </div>
        <span className={`rounded-xl p-3 ${accent}`}>
          <Icon size={20} aria-hidden="true" />
        </span>
      </div>
      {/* Explain the source or scope of the metric instead of implying a trend. */}
      <p className="text-xs text-slate-500 dark:text-slate-400">{detail}</p>
    </article>
  );
}

// Render one honest service indicator using the response returned by its health endpoint.
function ServiceIndicator({ label, status, detail }) {
  // Map known endpoint responses to accessible status colors without conflating services.
  const isHealthy = status === "healthy" || status === "operational";
  const isUnknown = status === "unknown";
  const colorClass = isHealthy
    ? "bg-emerald-400"
    : isUnknown
      ? "bg-slate-400"
      : "bg-rose-400";

  // Show a neutral unknown state when the health endpoint has not returned a result.
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900/70">
      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${colorClass}`} aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">{label}</p>
        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{detail}</p>
      </div>
    </div>
  );
}

// Export the existing dashboard route as a data-backed view over the current Express APIs.
export default function Dashboard() {
  // Reuse current route navigation for authentication redirects and quick actions.
  const navigate = useNavigate();
  // Reuse the app theme context rather than introducing a dashboard-only theme.
  const { theme } = useTheme();
  // Store the personalized name decoded from the same access token used for API requests.
  const [userName, setUserName] = useState("User");
  // Store aggregate metrics returned by the authenticated stats endpoint.
  const [stats, setStats] = useState(null);
  // Store the actual recent analysis records returned by the authenticated history endpoint.
  const [history, setHistory] = useState([]);
  // Track initial loading separately from refresh actions for clear feedback.
  const [loading, setLoading] = useState(true);
  // Track refresh activity so users can refresh without losing the current data view.
  const [refreshing, setRefreshing] = useState(false);
  // Store API errors and avoid substituting invented records when requests fail.
  const [error, setError] = useState("");
  // Store API and AI endpoint health independently; the backend has no database health route.
  const [apiHealth, setApiHealth] = useState("unknown");
  const [aiHealth, setAiHealth] = useState("unknown");

  // Load real summary, history, and separately reported service endpoint health.
  const fetchDashboardData = useCallback(async () => {
    // Read the existing session token and redirect using the established auth flow if absent.
    const token = localStorage.getItem("access_token");
    if (!token) {
      navigate("/login");
      return;
    }

    // Keep the dashboard interactive during refreshes and clear only the previous request error.
    setRefreshing(true);
    setError("");

    // Decode the current user's display name without changing or extending authentication.
    try {
      const decoded = jwtDecode(token);
      setUserName(decoded.name ? decoded.name.split(" ")[0] : "User");
    } catch {
      setUserName("User");
    }

    // Fetch endpoint health independently so one service failure does not mislabel another.
    const [apiResult, aiResult] = await Promise.allSettled([
      fetch(`${API_URL}/`),
      fetch(`${API_URL}/chat/health`),
    ]);
    if (apiResult.status === "fulfilled" && apiResult.value.ok) {
      setApiHealth("healthy");
    } else {
      setApiHealth("offline");
    }
    if (aiResult.status === "fulfilled" && aiResult.value.ok) {
      try {
        const healthData = await aiResult.value.json();
        setAiHealth(healthData.status || "unknown");
      } catch {
        setAiHealth("unknown");
      }
    } else {
      setAiHealth("offline");
    }

    // Request the same authenticated dashboard data already used by the existing page.
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [statsResponse, historyResponse] = await Promise.all([
        fetch(`${API_URL}/contracts/stats/summary`, { headers }),
        fetch(`${API_URL}/contracts/history?limit=50&offset=0`, { headers }),
      ]);

      // Preserve the existing expired-token behavior when either protected endpoint rejects auth.
      if (statsResponse.status === 401 || historyResponse.status === 401) {
        localStorage.removeItem("access_token");
        navigate("/login");
        return;
      }

      // Treat failed data responses as unavailable instead of presenting generated sample content.
      if (!statsResponse.ok || !historyResponse.ok) {
        throw new Error("Dashboard data could not be loaded. Please try again.");
      }

      // Save actual API responses; each history row remains distinct by its database record ID.
      const [statsData, historyData] = await Promise.all([
        statsResponse.json(),
        historyResponse.json(),
      ]);
      setStats(statsData);
      setHistory(Array.isArray(historyData) ? historyData : []);
    } catch (requestError) {
      // Keep current records on refresh errors and show a useful empty-state message on first load.
      console.error("Dashboard data request failed:", requestError);
      setError(requestError.message || "Unable to connect to the dashboard API.");
      // Leave any previously loaded real records visible when a refresh temporarily fails.
    } finally {
      // End both loading states after every completed fetch attempt.
      setLoading(false);
      setRefreshing(false);
    }
  }, [navigate]);

  // Fetch the dashboard once when the route becomes active.
  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Build chart rows from the real contract type aggregate returned by the API.
  const contractTypeRows = useMemo(() => {
    const typeEntries = Object.entries(stats?.contract_types || {}).sort((left, right) => right[1] - left[1]);
    const highestCount = Math.max(1, ...typeEntries.map(([, count]) => count));
    return typeEntries.slice(0, 5).map(([name, count]) => ({
      name,
      count,
      width: `${Math.max(8, (count / highestCount) * 100)}%`,
    }));
  }, [stats]);

  // Derive the newest real record timestamp for the small dashboard context line.
  const latestActivity = history[0]?.analysis_date
    ? formatTimestamp(history[0].analysis_date)
    : null;

  // Keep the existing dark identity while giving mobile content room below the compact sidebar.
  return (
    <div className={`${theme === "dark" ? "dark" : ""} min-h-screen overflow-x-hidden bg-slate-50 font-sans text-slate-900 transition-colors dark:bg-[#030712] dark:text-white`}>
      {/* Keep the existing sidebar and routes while allowing it to adapt at narrow widths. */}
      <Sidebar />

      {/* Offset desktop content for the fixed sidebar and mobile content for the top navigation. */}
      <main className="mx-auto min-h-screen w-full max-w-[1600px] px-4 pb-10 pt-36 sm:px-6 md:ml-64 md:w-[calc(100%-16rem)] md:px-8 md:pt-8 xl:px-10">
        {/* Present the welcome and refresh controls as one clear page heading. */}
        <header className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-700 dark:text-cyan-300">Contract intelligence workspace</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
              Welcome back, <span className="bg-gradient-to-r from-cyan-500 to-blue-500 bg-clip-text text-transparent">{userName}</span>
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Your contract activity and analysis at a glance.</p>
          </div>
          {/* Refresh the same real endpoints without showing fake live-update copy. */}
          <button
            type="button"
            onClick={fetchDashboardData}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-cyan-300 hover:text-cyan-700 disabled:cursor-wait disabled:opacity-60 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-cyan-900 dark:hover:text-cyan-300 sm:self-auto"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} aria-hidden="true" />
            Refresh data
          </button>
        </header>

        {/* Show the backend and chatbot endpoint statuses separately; database/model health is not exposed. */}
        <section aria-label="Service status" className="mb-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950/60">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
            <Activity size={16} className="text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
            Service status
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <ServiceIndicator label="Express API" status={apiHealth} detail={apiHealth === "healthy" ? "Root health endpoint reachable" : apiHealth === "unknown" ? "Checking endpoint" : "Endpoint unavailable"} />
            <ServiceIndicator label="AI chat endpoint" status={aiHealth} detail={aiHealth === "unknown" ? "Checking endpoint" : `Health endpoint: ${aiHealth}`} />
            <ServiceIndicator label="Database connectivity" status="unknown" detail="Not reported by an API health endpoint" />
          </div>
        </section>

        {/* Keep API failures visible and let the rest of the page show an honest empty state. */}
        {error && (
          <div role="alert" className="mb-6 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200">
            <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Use only statistics returned from the Mongo-backed summary endpoint. */}
        <section aria-label="Contract statistics" className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Total analyses" value={stats?.total_analyses ?? "—"} detail="Saved contract analysis records" icon={FileSearch} accent="bg-cyan-50 text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300" loading={loading} />
          <MetricCard label="Average confidence" value={stats ? `${Number(stats.average_confidence || 0).toFixed(1)}%` : "—"} detail="Mean model classification confidence" icon={ShieldCheck} accent="bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300" loading={loading} />
          <MetricCard label="Most common type" value={stats?.most_common_type || "—"} detail="Most frequent saved classification" icon={BarChart3} accent="bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300" loading={loading} />
          <MetricCard label="Latest analysis" value={latestActivity?.relative || (stats?.latest_analysis ? formatTimestamp(stats.latest_analysis).relative : "—")} detail={latestActivity?.absolute || "From the latest saved analysis timestamp"} icon={Clock3} accent="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300" loading={loading} />
        </section>

        {/* Keep the existing quick actions connected to the application's current destinations. */}
        <section aria-label="Quick actions" className="mb-7 grid gap-4 lg:grid-cols-3">
          {[
            { title: "Analyze a contract", description: "Upload a PDF for classification and analysis.", icon: Upload, path: "/risk", color: "text-cyan-600 dark:text-cyan-300" },
            { title: "Generate a contract", description: "Open the contract drafting workspace.", icon: FilePlus2, path: "/generate", color: "text-violet-600 dark:text-violet-300" },
            { title: "Open negotiator", description: "Continue a contract conversation with the assistant.", icon: Bot, path: "/negotiator", color: "text-blue-600 dark:text-blue-300" },
          // JSX component identifiers are valid render uses even though the base linter does not detect them.
          // eslint-disable-next-line no-unused-vars
          ].map(({ title, description, icon: Icon, path, color }) => (
            <button
              key={path}
              type="button"
              onClick={() => navigate(path)}
              className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-300 dark:border-slate-800 dark:bg-slate-950/70 dark:hover:border-cyan-900"
            >
              <span className={`rounded-xl bg-slate-100 p-3 dark:bg-slate-900 ${color}`}><Icon size={20} aria-hidden="true" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-slate-900 dark:text-white">{title}</span>
                <span className="mt-1 block text-xs leading-5 text-slate-500 dark:text-slate-400">{description}</span>
              </span>
              <ArrowUpRight size={16} className="shrink-0 text-slate-400 transition group-hover:text-cyan-600 dark:group-hover:text-cyan-300" aria-hidden="true" />
            </button>
          ))}
        </section>

        {/* Pair actual recent records with category analytics computed from actual backend aggregates. */}
        <section className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.8fr)]">
          <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 sm:p-6">
            {/* Link to the existing full library while describing these as saved analyses. */}
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-950 dark:text-white">Recent analyses</h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Latest saved contract records</p>
              </div>
              <button type="button" onClick={() => navigate("/library")} className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:text-cyan-600 dark:text-cyan-300">
                Contract library <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>
            {/* Keep the wide table scrollable on narrow screens instead of clipping columns. */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="pb-3 pr-4 font-semibold">Contract</th>
                    <th className="pb-3 pr-4 font-semibold">Classification</th>
                    <th className="pb-3 pr-4 font-semibold">Confidence</th>
                    <th className="pb-3 text-right font-semibold">Analyzed</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && [1, 2, 3].map((row) => (
                    <tr key={row} className="border-b border-slate-100 dark:border-slate-900">
                      <td colSpan="4" className="py-4"><span className="block h-4 animate-pulse rounded bg-slate-100 dark:bg-slate-900" /></td>
                    </tr>
                  ))}
                  {!loading && history.length === 0 && (
                    <tr><td colSpan="4" className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">{error ? "Analysis records are unavailable until the API reconnects." : "No contract analyses have been saved yet."}</td></tr>
                  )}
                  {!loading && history.slice(0, 6).map((record) => {
                    // Render every database record separately so repeat filenames remain traceable.
                    const timestamp = formatTimestamp(record.analysis_date);
                    return (
                      <tr key={record.id} className="border-b border-slate-100 last:border-0 dark:border-slate-900">
                        <td className="max-w-[220px] py-4 pr-4">
                          <p className="truncate font-medium text-slate-800 dark:text-slate-100" title={record.filename}>{record.filename}</p>
                          <p className="mt-1 truncate text-[10px] text-slate-400" title={`Record ${record.id}`}>Record {record.id}</p>
                        </td>
                        <td className="py-4 pr-4 text-slate-600 dark:text-slate-300">{record.predicted_class || "Unclassified"}</td>
                        <td className="py-4 pr-4">
                          <span className="rounded-full bg-cyan-50 px-2.5 py-1 text-xs font-semibold text-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-200">{Number(record.confidence).toFixed(1)}%</span>
                        </td>
                        <td className="py-4 text-right text-xs text-slate-500 dark:text-slate-400" title={timestamp.absolute}>{timestamp.relative}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </article>

          {/* Present the available contract-type distribution, not unsupported risk counts. */}
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 sm:p-6">
            <div className="mb-5 flex items-start gap-3">
              <span className="rounded-xl bg-violet-50 p-2.5 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300"><BarChart3 size={18} aria-hidden="true" /></span>
              <div>
                <h2 className="font-semibold text-slate-950 dark:text-white">Contract type mix</h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Saved classifications from the summary endpoint</p>
              </div>
            </div>
            {loading ? (
              <div className="space-y-5" aria-label="Loading contract types">{[1, 2, 3].map((row) => <div key={row} className="h-8 animate-pulse rounded bg-slate-100 dark:bg-slate-900" />)}</div>
            ) : contractTypeRows.length ? (
              <div className="space-y-5">
                {contractTypeRows.map(({ name, count, width }) => (
                  <div key={name}>
                    <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                      <span className="truncate font-medium text-slate-700 dark:text-slate-200" title={name}>{name}</span>
                      <span className="shrink-0 text-slate-500 dark:text-slate-400">{count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-900">
                      <div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500" style={{ width }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 px-4 py-9 text-center dark:border-slate-800">
                <CheckCircle2 size={22} className="mx-auto mb-2 text-slate-400" aria-hidden="true" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">No classification data yet</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Analyze a contract to populate this chart.</p>
              </div>
            )}
            {/* Make the analytics scope clear where the API does not provide risk finding data. */}
            <p className="mt-5 border-t border-slate-100 pt-4 text-[11px] leading-5 text-slate-500 dark:border-slate-800 dark:text-slate-400">
              Risk findings and database connectivity are not currently exposed by dashboard endpoints.
            </p>
          </article>
        </section>

        {/* Label activity based on saved analysis records and their actual timestamps. */}
        <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <Activity size={17} className="text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
            <h2 className="font-semibold text-slate-950 dark:text-white">Recent activity</h2>
          </div>
          {loading ? (
            <div className="h-14 animate-pulse rounded bg-slate-100 dark:bg-slate-900" />
          ) : history.length ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {history.slice(0, 4).map((record) => {
                // Use the same real history fields and timestamp format as the table above.
                const timestamp = formatTimestamp(record.analysis_date);
                return (
                  <div key={record.id} className="flex min-w-0 gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70">
                    <span className="mt-0.5 rounded-lg bg-cyan-50 p-2 text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300"><FileSearch size={15} aria-hidden="true" /></span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100" title={record.filename}>{record.filename}</p>
                      <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">{record.predicted_class || "Unclassified"}</p>
                      <time className="mt-2 block text-[10px] text-slate-400" dateTime={record.analysis_date || undefined} title={timestamp.absolute}>{timestamp.relative}</time>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="py-4 text-sm text-slate-500 dark:text-slate-400">No saved analysis activity is available.</p>
          )}
        </section>
      </main>
    </div>
  );
}
