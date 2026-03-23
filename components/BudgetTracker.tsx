import React from 'react';

interface BudgetTrackerProps {
  total: number;
  budget: number;
}

const BudgetTracker: React.FC<BudgetTrackerProps> = ({ total, budget }) => {
  const percentage = Math.min((total / budget) * 100, 100);
  const remaining = budget - total;

  let progressBarColor = 'bg-primary';
  if (percentage > 90) {
    progressBarColor = 'bg-danger';
  } else if (percentage > 75) {
    progressBarColor = 'bg-accent';
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-baseline">
        <span className="text-gray-600 dark:text-gray-300">Spent: <span className="font-bold text-gray-800 dark:text-gray-100">₹{total.toFixed(2)}</span></span>
        <span className="text-gray-600 dark:text-gray-300">Budget: <span className="font-bold text-gray-800 dark:text-gray-100">₹{budget.toFixed(2)}</span></span>
      </div>
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4">
        <div
          className={`h-4 rounded-full transition-all duration-500 ${progressBarColor}`}
          style={{ width: `${percentage}%` }}
        ></div>
      </div>
      <div className="text-center font-semibold">
        {remaining >= 0 ? (
          <p className="text-secondary dark:text-green-400">₹{remaining.toFixed(2)} Remaining</p>
        ) : (
          <p className="text-danger">₹{Math.abs(remaining).toFixed(2)} Over Budget</p>
        )}
      </div>
    </div>
  );
};

export default BudgetTracker;