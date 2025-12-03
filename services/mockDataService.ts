import { SystemMetrics, Process, Forecast } from '../types';

const HISTORY_LENGTH = 30;

// Default definitions for simulation
const PROCESS_DEFS = [
  { pid: 4521, name: 'chrome.exe' },
  { pid: 8923, name: 'Code.exe' },
  { pid: 1120, name: 'node.exe' },
  { pid: 672,  name: 'svchost.exe' },
  { pid: 221,  name: 'explorer.exe' },
  { pid: 9912, name: 'MsMpEng.exe' },
  { pid: 561,  name: 'Docker.service' },
  { pid: 3321, name: 'postgres.exe' },
  { pid: 771,  name: 'slack.exe' },
  { pid: 442,  name: 'figma_agent.exe' },
  { pid: 10,   name: 'kernel_task' },
  { pid: 119,  name: 'WindowServer' },
  { pid: 8821, name: 'Spotify' },
  { pid: 331,  name: 'zoom.us' },
  { pid: 1,    name: 'systemd' }
];

const generateHistory = (base: number) => {
    return Array.from({ length: HISTORY_LENGTH }, (_, i) => ({
        time: `${HISTORY_LENGTH - i}s ago`,
        value: Math.max(0, base + (Math.random() - 0.5) * 15),
    }));
};

export const getInitialData = (): SystemMetrics => {
    return {
        cpu: { value: 35, isAnomaly: false, history: generateHistory(35) },
        ram: { value: 60, isAnomaly: false, history: generateHistory(60) },
        disk: { value: 15, isAnomaly: false, history: generateHistory(15) },
        network: { value: 5, isAnomaly: false, history: generateHistory(5) },
    };
};

export const getInitialProcesses = (): Process[] => {
    return PROCESS_DEFS.map(def => ({
        ...def,
        cpu: Math.random() * 30,
        memory: Math.random() * 40,
        disk: Math.random() * 5,
        network: Math.random() * 2,
    })).sort((a, b) => b.cpu - a.cpu);
};

// Interface for data coming from the real local backend
export interface MetricSnapshot {
    cpu: number;
    ram: number;
    disk: number;
    network: number;
    processes: Process[];
}

// Attempt to fetch from local agent
export const fetchSystemStats = async (): Promise<MetricSnapshot | null> => {
    try {
        const controller = new AbortController();
        // Increased timeout to 2000ms to allow Python script enough time to measure CPU/IO
        const timeoutId = setTimeout(() => controller.abort(), 2000);
        
        const res = await fetch('http://localhost:3001/stats', { 
            signal: controller.signal,
            headers: { 'Accept': 'application/json' }
        });
        clearTimeout(timeoutId);
        
        if (!res.ok) return null;
        return await res.json();
    } catch {
        return null;
    }
};

const updateProcessesMock = (currentProcesses: Process[]): Process[] => {
    return currentProcesses.map(proc => {
        const cpuChange = (Math.random() - 0.5) * 5; 
        const memChange = (Math.random() - 0.5) * 2;
        const diskChange = (Math.random() - 0.5) * 1.5;
        const netChange = (Math.random() - 0.5) * 1;

        let newCpu = Math.max(0, Math.min(100, proc.cpu + cpuChange));
        let newMem = Math.max(0, Math.min(100, proc.memory + memChange));
        
        return {
            ...proc,
            cpu: newCpu,
            memory: newMem,
            disk: Math.max(0, proc.disk + diskChange),
            network: Math.max(0, proc.network + netChange),
        };
    }).sort((a, b) => b.cpu - a.cpu);
};

const generateForecasts = (metrics: SystemMetrics): Forecast[] => {
    return [
        { metricName: 'CPU Usage', prediction: Math.max(0, Math.min(100, metrics.cpu.value + (Math.random() - 0.4) * 10)), confidence: Math.random() * 0.2 + 0.75 },
        { metricName: 'RAM Usage', prediction: Math.max(0, Math.min(100, metrics.ram.value + (Math.random() - 0.5) * 5)), confidence: Math.random() * 0.15 + 0.80 },
    ];
};

export const generateNewData = (
    currentMetrics: SystemMetrics, 
    currentProcesses: Process[],
    realData?: MetricSnapshot
) => {
    const newMetrics = { ...currentMetrics };
    
    // Helper to update a single metric with history
    const updateMetric = (key: keyof SystemMetrics, value: number, isReal: boolean) => {
        const metric = newMetrics[key];
        
        // If simulated, add some random jitter/anomaly logic
        let nextValue = value;
        let isAnomaly = false;

        if (!isReal) {
             const change = (Math.random() - 0.45) * 5;
             nextValue = Math.max(0, Math.min(100, metric.value + change));
             isAnomaly = Math.random() < 0.05;
             if (isAnomaly) nextValue = Math.min(100, nextValue + Math.random() * 20 + 10);
        } else {
             // Simple anomaly threshold for real data
             if (key === 'cpu' && value > 90) isAnomaly = true;
             if (key === 'ram' && value > 95) isAnomaly = true;
        }

        const newHistory = [...metric.history.slice(1), { time: 'now', value: nextValue }];
        
        newMetrics[key] = {
            value: nextValue,
            isAnomaly: isAnomaly,
            history: newHistory.map((h, i) => ({...h, time: `${HISTORY_LENGTH - 1 - i}s`})),
        };
    };

    if (realData) {
        updateMetric('cpu', realData.cpu, true);
        updateMetric('ram', realData.ram, true);
        updateMetric('disk', realData.disk, true);
        updateMetric('network', realData.network, true);
    } else {
        // Fallback to simulation
        Object.keys(newMetrics).forEach(key => {
            updateMetric(key as keyof SystemMetrics, newMetrics[key as keyof SystemMetrics].value, false);
        });
    }

    let newProcesses: Process[];
    if (realData) {
        newProcesses = realData.processes.sort((a,b) => b.cpu - a.cpu);
    } else if (!currentProcesses || currentProcesses.length === 0) {
        newProcesses = getInitialProcesses();
    } else {
        newProcesses = updateProcessesMock(currentProcesses);
    }

    return {
        newMetrics: newMetrics as SystemMetrics,
        newProcesses: newProcesses,
        newForecasts: generateForecasts(newMetrics as SystemMetrics)
    };
};