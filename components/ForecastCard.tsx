
import React from 'react';
import { Forecast } from '../types';
import {TrendingUpIcon} from './icons';

interface ForecastCardProps {
    forecast: Forecast;
}

const ForecastCard: React.FC<ForecastCardProps> = ({ forecast }) => {
    return (
        <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
            <div className="flex items-center space-x-3">
                <div className="p-2 bg-indigo-100 dark:bg-indigo-900/50 rounded-full">
                    <TrendingUpIcon className="w-5 h-5 text-indigo-500 dark:text-indigo-400" />
                </div>
                <div>
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{forecast.metricName} (next 5m)</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Confidence: {(forecast.confidence * 100).toFixed(0)}%</p>
                </div>
            </div>
            <p className="text-lg font-semibold text-gray-900 dark:text-white">{forecast.prediction.toFixed(1)}%</p>
        </div>
    );
};

export default ForecastCard;
