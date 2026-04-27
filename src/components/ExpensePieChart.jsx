import React from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Pie } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

export function ExpensePieChart({ transactions }) {
  // Aggregate expenses by category
  const expensesByCategory = transactions.reduce((acc, curr) => {
    if (curr.type === 'expense') {
      acc[curr.category] = (acc[curr.category] || 0) + curr.amount;
    }
    return acc;
  }, {});

  const labels = Object.keys(expensesByCategory);
  const dataValues = Object.values(expensesByCategory);

  const data = {
    labels,
    datasets: [
      {
        data: dataValues,
        backgroundColor: [
          '#8b5cf6', // Violet
          '#10b981', // Emerald
          '#f59e0b', // Amber
          '#f43f5e', // Rose
          '#3b82f6', // Blue
          '#64748b'  // Slate
        ],
        borderWidth: 0,
        hoverOffset: 4
      },
    ],
  };

  const options = {
    plugins: {
      legend: {
        position: 'right',
        labels: {
          color: '#64748b',
          font: {
            family: "'Inter', sans-serif"
          }
        }
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        titleFont: { family: "'Inter', sans-serif" },
        bodyFont: { family: "'Inter', sans-serif" },
        padding: 12,
        cornerRadius: 8,
      }
    },
    maintainAspectRatio: false,
  };

  return (
    <div style={{ height: '250px', width: '100%' }}>
      {labels.length > 0 ? (
        <Pie data={data} options={options} />
      ) : (
        <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
          <p className="text-muted">No data available</p>
        </div>
      )}
    </div>
  );
}
