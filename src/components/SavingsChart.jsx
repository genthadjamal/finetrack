import React from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import { Line } from 'react-chartjs-2';
import { format } from 'date-fns';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

export function SavingsChart({ allSavings }) {
  // Sort the months in chronological order
  const months = Object.keys(allSavings || {}).sort();
  
  const labels = months.map(m => {
    try {
      return format(new Date(m + '-01'), 'MMM yyyy');
    } catch {
      return m;
    }
  });
  
  const dataValues = months.map(m => allSavings[m]);

  const data = {
    labels,
    datasets: [
      {
        label: 'Total Savings',
        data: dataValues,
        borderColor: '#10b981', // Emerald growth color
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        borderWidth: 3,
        pointBackgroundColor: '#10b981',
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: '#10b981',
        pointRadius: 4,
        pointHoverRadius: 6,
        fill: true,
        tension: 0.4
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        titleFont: { family: "'Inter', sans-serif" },
        bodyFont: { family: "'Inter', sans-serif" },
        padding: 12,
        cornerRadius: 8,
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#64748b', font: { family: "'Inter', sans-serif" } }
      },
      y: {
        grid: { color: 'rgba(0,0,0,0.05)' },
        ticks: { color: '#64748b', font: { family: "'Inter', sans-serif" } },
        beginAtZero: true
      }
    }
  };

  return (
    <div style={{ height: '250px', width: '100%' }}>
      {labels.length > 0 ? (
        <Line data={data} options={options} />
      ) : (
        <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
          <p className="text-muted">No savings history available</p>
        </div>
      )}
    </div>
  );
}
