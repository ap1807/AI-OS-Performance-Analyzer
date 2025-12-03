import { GoogleGenAI, Type } from "@google/genai";
import { SystemMetrics, Process, AIAnalysisResult } from '../types';

interface PerformancePayload {
    metrics: SystemMetrics;
    processes: Process[];
}

export const analyzePerformanceData = async (payload: PerformancePayload): Promise<AIAnalysisResult> => {
    try {
        const apiKey = process.env.API_KEY;
        // Fallback if no key is configured
        if (!apiKey) {
            console.warn("API_KEY is missing. Returning local heuristic analysis.");
            return generateLocalAnalysis(payload);
        }

        const ai = new GoogleGenAI({ apiKey });
        const { metrics, processes } = payload;
        const topProcesses = processes.slice(0, 5);

        // Calculate trends for context
        const cpuTrend = analyzeTrend(metrics.cpu.history);
        const ramTrend = analyzeTrend(metrics.ram.history);

        const prompt = `
        Analyze this real-time system snapshot.
        
        **System Status:**
        - CPU: ${metrics.cpu.value.toFixed(1)}% (${cpuTrend}) ${metrics.cpu.isAnomaly ? '[ANOMALY]' : ''}
        - RAM: ${metrics.ram.value.toFixed(1)}% (${ramTrend}) ${metrics.ram.isAnomaly ? '[ANOMALY]' : ''}
        - Disk: ${metrics.disk.value.toFixed(1)} MB/s
        - Net: ${metrics.network.value.toFixed(1)} Mbps

        **Top Processes:**
        ${topProcesses.map(p => `- ${p.name} (CPU: ${p.cpu.toFixed(1)}%, Mem: ${p.memory.toFixed(1)}%)`).join('\n')}

        Provide a structured analysis:
        1. bottlenecks: Identify the main resource constraint or "None".
        2. optimizations: List 2 specific actions to improve performance (e.g. "End process X", "Free RAM").
        3. forecast: Predict system state in the next 10 minutes based on trends.
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        bottlenecks: { type: Type.STRING },
                        optimizations: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING }
                        },
                        forecast: { type: Type.STRING }
                    }
                }
            }
        });

        const jsonText = response.text || "{}";
        return JSON.parse(jsonText) as AIAnalysisResult;

    } catch (error) {
        console.error("Gemini analysis failed:", error);
        return generateLocalAnalysis(payload);
    }
};

const analyzeTrend = (history: { value: number }[]) => {
    if (!history || history.length < 5) return "stable";
    const recent = history.slice(-5).map(h => h.value);
    const avgStart = recent[0];
    const avgEnd = recent[recent.length - 1];
    if (avgEnd > avgStart * 1.1) return "rising";
    if (avgEnd < avgStart * 0.9) return "falling";
    return "stable";
};

const generateLocalAnalysis = (payload: PerformancePayload): AIAnalysisResult => {
    const { metrics, processes } = payload;
    const topProc = processes[0];
    const result: AIAnalysisResult = {
        bottlenecks: "None detected.",
        optimizations: ["Maintain current workload."],
        forecast: "System stability expected to continue."
    };

    if (metrics.cpu.value > 80) {
        result.bottlenecks = `Critical CPU usage (${metrics.cpu.value.toFixed(0)}%)`;
        result.optimizations = [`Consider limiting '${topProc.name}'`, "Close unused background tabs"];
        result.forecast = "CPU thermal throttling likely if load persists.";
    } else if (metrics.ram.value > 85) {
        result.bottlenecks = "Memory capacity critical";
        result.optimizations = ["Close memory-intensive applications", "Flush system cache"];
        result.forecast = "Potential swapping/slowdown imminent.";
    }

    return result;
};
