import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar
} from "recharts";

export default function Chart({ articles }) {

  // ---------------------------
  // 1. CATEGORY DISTRIBUTION
  // ---------------------------
  const categoryCount = {};

  articles.forEach((a) => {
    const cat = a.category || "Other";
    categoryCount[cat] = (categoryCount[cat] || 0) + 1;
  });

  const pieData = Object.keys(categoryCount).map((key) => ({
    name: key,
    value: categoryCount[key],
  }));

  // ---------------------------
  // 2. TREND OVER TIME
  // ---------------------------
  const trendMap = {};

  articles.forEach((a) => {
    const date = new Date(a.scraped_at).toLocaleDateString();

    if (!trendMap[date]) {
      trendMap[date] = 0;
    }

    trendMap[date]++;
  });

  const trendData = Object.keys(trendMap).map((date) => ({
    date,
    count: trendMap[date],
  }));

  // ---------------------------
  // 3. TOP SOURCES
  // ---------------------------
  const sourceCount = {};

  articles.forEach((a) => {
    const src = a.source || "Unknown";
    sourceCount[src] = (sourceCount[src] || 0) + 1;
  });

  const sourceData = Object.keys(sourceCount)
    .map((key) => ({
      name: key,
      value: sourceCount[key],
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5); // top 5

  const COLORS = [
    "#3b82f6",
    "#10b981",
    "#f59e0b",
    "#ef4444",
    "#8b5cf6",
    "#14b8a6",
  ];

  return (
    <div className="space-y-6">

      {/* PIE CHART */}
      <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow">
        <h2 className="text-lg font-semibold text-center mb-4 dark:text-white">
          📊 Category Distribution
        </h2>

        <div className="w-full h-64">
          <ResponsiveContainer>
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                innerRadius={50}
                outerRadius={90}
                paddingAngle={3}
              >
                {pieData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>

              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* TREND LINE CHART */}
      <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow">
        <h2 className="text-lg font-semibold text-center mb-4 dark:text-white">
          📈 News Trend (Live)
        </h2>

        <div className="w-full h-64">
          <ResponsiveContainer>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="#3b82f6" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* TOP SOURCES */}
      <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow">
        <h2 className="text-lg font-semibold text-center mb-4 dark:text-white">
          🏆 Top Sources
        </h2>

        <div className="w-full h-64">
          <ResponsiveContainer>
            <BarChart data={sourceData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#10b981" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
}