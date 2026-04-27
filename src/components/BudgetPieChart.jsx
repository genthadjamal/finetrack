import React from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

export function BudgetPieChart({ categoryBudgets }) {
  // Only show categories that have a budget set greater than 0
  const activeBudgets = Object.entries(categoryBudgets).filter(([_, amount]) => amount > 0);
  
  const ObjectFromEntries = activeBudgets.reduce((acc, [key, val]) => {
    acc[key] = val;
    return acc;
  }, {});

  const labels = Object.keys(ObjectFromEntries);
  const dataValues = Object.values(ObjectFromEntries);

  const data = {
    labels,
    datasets: [
      {
        data: dataValues,
        backgroundColor: [
          '#3b82f6', // Blue
          '#10b981', // Emerald
          '#f59e0b', // Amber
          '#8b5cf6', // Violet
          '#f43f5e', // Rose
          '#06b6d4', // Cyan
          '#a855f7', // Purple
          '#ec4899', // Pink
          '#14b8a6', // Teal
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
    cutout: '65%', // makes it a doughnut chart
  };

  return (
    <div style={{ height: '300px', width: '100%' }}>
      {labels.length > 0 ? (
        <Doughnut data={data} options={options} />
      ) : (
        <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
          <p className="text-muted">No budgets set yet</p>
        </div>
      )}
    </div>
  );
}
