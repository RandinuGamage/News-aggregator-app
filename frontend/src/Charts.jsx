import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";

export default function Chart({ articles }) {

  // Count categories
  const categoryCount = {};
  articles.forEach((article) => {
    const category = article.category || "Other";
    categoryCount[category] = (categoryCount[category] || 0) + 1;
  });

  // Convert to chart data
  const data = Object.keys(categoryCount).map((key) => ({
    name: key,
    value: categoryCount[key],
  }));

  // Premium color palette
  const COLORS = [
    "#3b82f6", // blue
    "#10b981", // green
    "#f59e0b", // yellow
    "#ef4444", // red
    "#8b5cf6", // purple
    "#14b8a6", // teal
  ];

  return (
    <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm mb-6 transition">
      
      {/* Title */}
      <h2 className="text-lg md:text-xl font-semibold text-center mb-4 dark:text-white">
        📊 Category Insights
      </h2>

      {/* Chart Container */}
      <div className="w-full h-65 flex justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              outerRadius="80%"
              innerRadius="40%"   // donut style (premium look)
              paddingAngle={3}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[index % COLORS.length]}
                />
              ))}
            </Pie>

            {/* Tooltip */}
            <Tooltip
              contentStyle={{
                borderRadius: "10px",
                border: "none",
              }}
            />

            {/* Legend */}
            <Legend
              verticalAlign="bottom"
              height={36}
              wrapperStyle={{
                fontSize: "12px",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}