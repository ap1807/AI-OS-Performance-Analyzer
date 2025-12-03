import React from 'react';
import { Process } from '../types';

interface ProcessTableProps {
  processes: Process[];
}

const ProcessTable: React.FC<ProcessTableProps> = ({ processes }) => {
  return (
    <div className="flex flex-col h-full">
        <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Top Processes</h3>
            <div className="flex items-center space-x-2">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                </span>
                <span className="text-sm text-gray-500 dark:text-gray-400">Live Updates</span>
            </div>
        </div>
        <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 table-fixed">
                <thead className="bg-gray-50 dark:bg-gray-800">
                    <tr>
                        <th scope="col" className="w-[15%] px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">PID</th>
                        <th scope="col" className="w-[25%] px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Name</th>
                        <th scope="col" className="w-[15%] px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">CPU (%)</th>
                        <th scope="col" className="w-[15%] px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Memory (%)</th>
                        <th scope="col" className="w-[15%] px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Disk (MB/s)</th>
                        <th scope="col" className="w-[15%] px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Network (Mbps)</th>
                    </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700 tabular-nums">
                    {processes.map((process) => (
                        <tr key={process.pid} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors duration-150 ease-in-out">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white truncate">{process.pid}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300 truncate">{process.name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                                <div className="flex items-center">
                                    <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full mr-2 overflow-hidden">
                                        <div 
                                            className={`h-full rounded-full ${process.cpu > 50 ? 'bg-red-500' : process.cpu > 20 ? 'bg-yellow-500' : 'bg-green-500'}`} 
                                            style={{ width: `${Math.min(100, process.cpu)}%`, transition: 'width 0.5s ease-in-out' }}
                                        ></div>
                                    </div>
                                    <span className={`font-semibold w-10 text-right ${process.cpu > 10 ? 'text-blue-600 dark:text-blue-400' : ''}`}>
                                        {process.cpu.toFixed(1)}
                                    </span>
                                </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{process.memory.toFixed(1)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{process.disk.toFixed(1)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{process.network.toFixed(1)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </div>
  );
};

export default ProcessTable;