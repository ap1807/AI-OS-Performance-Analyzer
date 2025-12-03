import React, { useState, useEffect, useRef, useCallback } from 'react';
import { SystemMetrics, Process, Forecast, AIAnalysisResult } from '../types';
import { getInitialData, generateNewData, getInitialProcesses, fetchSystemStats } from '../services/mockDataService';
import { analyzePerformanceData } from '../services/geminiService';
import MetricCard from './MetricCard';
import ProcessTable from './ProcessTable';
import TimeChart from './TimeChart';
import ForecastCard from './ForecastCard';
import { BrainCircuitIcon, DownloadIcon, FileTextIcon, AlertTriangleIcon, CheckCircleIcon, TrendingUpIcon } from './icons';

const Dashboard: React.FC = () => {
    const [metrics, setMetrics] = useState<SystemMetrics>(getInitialData());
    const [processes, setProcesses] = useState<Process[]>(getInitialProcesses());
    const [forecasts, setForecasts] = useState<Forecast[]>([]);
    const [analysisResult, setAnalysisResult] = useState<AIAnalysisResult | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
    const [isLive, setIsLive] = useState<boolean>(false);
    const [showHelp, setShowHelp] = useState<boolean>(false);

    // Use a ref to store current state for the update loop
    const stateRef = useRef({ metrics, processes });
    // Ref to prevent spamming auto-analysis
    const lastAutoAnalysisRef = useRef<number>(0);

    useEffect(() => {
        stateRef.current = { metrics, processes };
    }, [metrics, processes]);

    const handleAnalyze = useCallback(async (currentMetrics = metrics, currentProcesses = processes) => {
        setIsAnalyzing(true);
        try {
            const result = await analyzePerformanceData({ metrics: currentMetrics, processes: currentProcesses });
            setAnalysisResult(result);
        } catch (error) {
            console.error("Analysis failed:", error);
        } finally {
            setIsAnalyzing(false);
        }
    }, [metrics, processes]);

    useEffect(() => {
        let isMounted = true;
        let timeoutId: NodeJS.Timeout;

        const updateLoop = async () => {
            const { metrics: currentMetrics, processes: currentProcesses } = stateRef.current;
            
            // Try to fetch real data
            const realData = await fetchSystemStats();
            
            if (!isMounted) return;
            
            const wasLive = isLive;
            const nowLive = !!realData;
            
            if (wasLive !== nowLive) {
                setIsLive(nowLive);
            }

            const { newMetrics, newProcesses, newForecasts } = generateNewData(
                currentMetrics, 
                currentProcesses,
                realData || undefined
            );
            
            setMetrics(newMetrics);
            setProcesses(newProcesses);
            setForecasts(newForecasts);

            // Adaptive polling: 
            // If live, poll faster (the backend blocks for 0.1s-0.5s, so we can request immediately)
            // If simulation, wait 1s to simulate realistic updates
            const delay = nowLive ? 500 : 1000;
            
            timeoutId = setTimeout(updateLoop, delay);
        };

        // Start the loop
        updateLoop();
        
        return () => {
            isMounted = false;
            clearTimeout(timeoutId);
        };
    }, []);

    // Auto-Analyze Effect
    useEffect(() => {
        const hasAnomaly = Object.values(metrics).some(m => m.isAnomaly);
        const cooldown = 60000; // 60 seconds cooldown
        
        // If anomaly detected, not currently analyzing, and cooldown has passed
        if (hasAnomaly && !isAnalyzing && (Date.now() - lastAutoAnalysisRef.current > cooldown)) {
            console.log("Anomaly detected! Triggering auto-analysis...");
            lastAutoAnalysisRef.current = Date.now();
            handleAnalyze(metrics, processes);
        }
    }, [metrics, processes, isAnalyzing, handleAnalyze]);

    return (
        <div className="container mx-auto p-4 sm:p-6 lg:p-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                <h2 className="text-xl font-bold text-gray-800 dark:text-white">System Overview</h2>
                
                <div className="relative">
                    <button 
                        onClick={() => setShowHelp(!showHelp)}
                        className={`flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-medium border transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-100 dark:focus:ring-offset-gray-900 ${isLive ? 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800 focus:ring-green-500' : 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800 focus:ring-amber-500 hover:bg-amber-200 dark:hover:bg-amber-900/50'}`}
                    >
                        <span className={`relative flex h-2 w-2 mr-1`}>
                          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isLive ? 'bg-green-400' : 'bg-amber-400'}`}></span>
                          <span className={`relative inline-flex rounded-full h-2 w-2 ${isLive ? 'bg-green-500' : 'bg-amber-500'}`}></span>
                        </span>
                        {isLive ? 'Live System Data' : 'Simulation Mode'}
                    </button>
                    
                    {showHelp && !isLive && (
                        <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 p-4 z-50 animate-in fade-in slide-in-from-top-2">
                            <div className="flex items-start">
                                <AlertTriangleIcon className="w-5 h-5 text-amber-500 mt-0.5 mr-2 flex-shrink-0" />
                                <div>
                                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white">Want Real Data?</h4>
                                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                                        You are viewing simulated data. To see your actual system stats, run the <code className="bg-gray-100 dark:bg-gray-900 px-1 py-0.5 rounded text-indigo-500">server.py</code> Python script locally on port 3001.
                                    </p>
                                    <button 
                                        onClick={() => setShowHelp(false)}
                                        className="mt-3 text-xs text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
                                    >
                                        Dismiss
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-6">
                <MetricCard title="CPU Usage" metric={metrics.cpu} unit="%" color="blue" />
                <MetricCard title="RAM Usage" metric={metrics.ram} unit="%" color="green" />
                <MetricCard title="Disk I/O" metric={metrics.disk} unit="MB/s" color="yellow" />
                <MetricCard title="Network" metric={metrics.network} unit="Mbps" color="purple" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                <div className="lg:col-span-2 bg-white dark:bg-gray-900 rounded-xl shadow-lg p-6">
                    <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">CPU & RAM History</h3>
                    <TimeChart data={metrics.cpu.history} dataKey="CPU" color="#3b82f6" />
                    <TimeChart data={metrics.ram.history} dataKey="RAM" color="#22c55e" />
                </div>
                <div className="space-y-6">
                    <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-6">
                         <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">AI Forecast</h3>
                         <div className="space-y-3">
                             {forecasts.map(f => <ForecastCard key={f.metricName} forecast={f} />)}
                         </div>
                    </div>
                    <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-6">
                        <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Actions</h3>
                        <div className="flex flex-col space-y-3">
                           <button 
                                onClick={() => handleAnalyze()}
                                disabled={isAnalyzing}
                                className="w-full flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400 disabled:cursor-not-allowed transition-all duration-200"
                            >
                                <BrainCircuitIcon className="w-5 h-5 mr-2"/>
                                {isAnalyzing ? 'Analyzing System...' : 'Get AI Insights'}
                            </button>
                            <button className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all duration-200">
                               <DownloadIcon className="w-5 h-5 mr-2" /> Export CSV
                            </button>
                             <button className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all duration-200">
                               <FileTextIcon className="w-5 h-5 mr-2" /> Export PDF
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {analysisResult && (
                 <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg border-l-4 border-indigo-500 p-6 mb-6 animate-in fade-in slide-in-from-top-2">
                    <div className="flex items-center mb-4">
                        <BrainCircuitIcon className="w-6 h-6 text-indigo-500 mr-2" />
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">AI Performance Analysis</h3>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Bottlenecks */}
                        <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
                            <h4 className="flex items-center text-sm font-bold text-red-800 dark:text-red-300 uppercase tracking-wide mb-2">
                                <AlertTriangleIcon className="w-4 h-4 mr-1.5" />
                                Bottlenecks
                            </h4>
                            <p className="text-sm text-gray-800 dark:text-gray-200">{analysisResult.bottlenecks}</p>
                        </div>

                        {/* Optimizations */}
                        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                            <h4 className="flex items-center text-sm font-bold text-green-800 dark:text-green-300 uppercase tracking-wide mb-2">
                                <CheckCircleIcon className="w-4 h-4 mr-1.5" />
                                Optimizations
                            </h4>
                            <ul className="space-y-1.5">
                                {analysisResult.optimizations.map((opt, i) => (
                                    <li key={i} className="flex items-start text-sm text-gray-800 dark:text-gray-200">
                                        <span className="mr-2">•</span>
                                        {opt}
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Forecast */}
                        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                            <h4 className="flex items-center text-sm font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wide mb-2">
                                <TrendingUpIcon className="w-4 h-4 mr-1.5" />
                                Forecast
                            </h4>
                            <p className="text-sm text-gray-800 dark:text-gray-200">{analysisResult.forecast}</p>
                        </div>
                    </div>
                </div>
            )}

            {isAnalyzing && !analysisResult && (
                 <div className="bg-gray-100 dark:bg-gray-800/50 p-6 rounded-xl mb-6 text-center animate-pulse border border-gray-200 dark:border-gray-700">
                    <BrainCircuitIcon className="w-8 h-8 text-indigo-400 mx-auto mb-3 animate-bounce" />
                    <p className="text-gray-600 dark:text-gray-300 font-medium">Gemini AI is analyzing real-time metrics...</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Identifying bottlenecks and generating forecasts</p>
                </div>
            )}

            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-6">
                <ProcessTable processes={processes} />
            </div>
        </div>
    );
};

export default Dashboard;
