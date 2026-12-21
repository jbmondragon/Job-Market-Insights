'use client';
// Only the parts of ECharts that the heatmap needs. The whole library is several times larger.
import ReactEChartsCore from 'echarts-for-react/lib/core';
import { HeatmapChart as Heatmap } from 'echarts/charts';
import { GridComponent, TooltipComponent, VisualMapComponent } from 'echarts/components';
import type { EChartsCoreOption } from 'echarts/core';
import * as echarts from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([Heatmap, GridComponent, TooltipComponent, VisualMapComponent, CanvasRenderer]);

export default function HeatmapChart({ option, height }: { option: EChartsCoreOption; height: number }) {
  return <ReactEChartsCore echarts={echarts} option={option} style={{ width: '100%', height }} notMerge />;
}
