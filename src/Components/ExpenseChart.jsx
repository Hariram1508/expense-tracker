// src/components/ExpenseChart.jsx

import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

// Register the components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

function ExpenseChart({ expenses }) {
  const chartData = {
    labels: expenses.map(exp => exp.description),
    datasets: [
      {
        label: 'Expense Amount ($)',
        data: expenses.map(exp => exp.amount),
        backgroundColor: 'rgba(41, 128, 185, 0.6)',
        borderColor: 'rgba(41, 128, 185, 1)',
        borderWidth: 1,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Expenses Breakdown',
      },
    },
  };

  return <Bar data={chartData} options={options} />;
}

export default ExpenseChart;