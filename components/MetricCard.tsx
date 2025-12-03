
import React from 'react';
import { LineChart, Line, ResponsiveContainer, YAxis } from 'recharts';
import { Metric } from '../types';
import { CpuIcon, MemoryStickIcon, HardDriveIcon, WifiIcon, AlertTriangleIcon } from './icons';

interface MetricCardProps {
    title: string;
    metric: Metric;
    unit: string;
    color: 'blue' | 'green' | 'yellow' | 'purple';
}

const colorClasses = {
    blue: {
        bg: 'bg-blue-100 dark:bg-blue-900/30',
        text: 'text-blue-600 dark:text-blue-400',
        stroke: '#3b82f6',
    },
    green: {
        bg: 'bg-green-100 dark:bg-green-900/30',
        text: 'text-green-600 dark:text-green-400',
        stroke: '#22c55e',
    },
    yellow: {
        bg: 'bg-yellow-100 dark:bg-yellow-900/30',
        text: 'text-yellow-600 dark:text-yellow-400',
        stroke: '#f59e0b',
    },
    purple: {
        bg: 'bg-purple-100 dark:bg-purple-900/30',
        text: 'text-purple-600 dark:text-purple-400',
        stroke: '#8b5cf6',
    },
};

const icons: { [key: string]: React.FC<React.SVGProps<SVGSVGElement>> } = {
    "CPU Usage": CpuIcon,
    "RAM Usage": MemoryStickIcon,
    "Disk I/O": HardDriveIcon,
    "Network": WifiIcon,
};

const MetricCard: React.FC<MetricCardProps> = ({ title, metric, unit, color }) => {
    const { bg, text, stroke } = colorClasses[color];
    const Icon = icons[title];

    return (
        <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-5 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
            <div className="flex items-start justify-between">
                <div>
                    <div className="flex items-center space-x-2">
                         <div className={`p-2 rounded-lg ${bg}`}>
                             <Icon className={`w-6 h-6 ${text}`} />
                         </div>
                        <h4 className="text-gray-500 dark:text-gray-400 font-medium">{title}</h4>
                    </div>
                    <div className="flex items-baseline mt-4">
                        <span className="text-4xl font-bold text-gray-900 dark:text-white">{metric.value.toFixed(1)}</span>
                        <span className="ml-2 text-lg text-gray-500 dark:text-gray-400">{unit}</span>
                    </div>
                </div>
                <div className="w-24 h-16 -mr-2">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={metric.history} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                            <YAxis domain={['dataMin - 10', 'dataMax + 10']} hide={true} />
                            <Line type="monotone" dataKey="value" stroke={stroke} strokeWidth={2} dot={false} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>
            {metric.isAnomaly && (
                <div className="flex items-center text-red-500 mt-2 text-sm">
                    <AlertTriangleIcon className="w-4 h-4 mr-1" />
                    <span>Anomaly Detected</span>
                </div>
            )}
        </div>
    );
};

export default MetricCard;
