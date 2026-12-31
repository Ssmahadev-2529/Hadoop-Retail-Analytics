import { CheckCircle2, Cpu, HardDrive, Info, Server, Terminal } from 'lucide-react'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import { formatNumber } from '../services/formatters'

function SpecRow({ label, value, mono = false, badge }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-2.5 text-sm last:border-b-0 dark:border-slate-800/80">
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
      <div className="flex items-center gap-2">
        {badge || (
          <span
            className={`font-semibold text-slate-900 tabular-nums dark:text-slate-100 ${
              mono ? 'font-mono text-xs' : ''
            }`}
          >
            {value}
          </span>
        )}
      </div>
    </div>
  )
}

export default function HadoopHdfsPage({ hadoopStatus, hdfsStatus }) {
  const metricEntries = Object.entries(hadoopStatus.metric_breakdown || {})

  return (
    <div className="space-y-6">
      {/* Execution Mode Clarification Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
        <Info
          className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400"
          aria-hidden="true"
        />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-indigo-950 dark:text-indigo-100">
              {hadoopStatus.execution_label}
            </h2>
            <StatusBadge variant="info">Local Mode (Not Multi-Node)</StatusBadge>
          </div>
          <p className="mt-1 text-xs text-indigo-800 dark:text-indigo-300">
            {hadoopStatus.execution_note}
          </p>
        </div>
      </div>

      {/* Hadoop MapReduce & HDFS Storage Two-Column Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard
          title="Hadoop MapReduce Execution"
          subtitle="Hadoop Streaming job metrics and pipeline configuration"
          action={<StatusBadge variant="success">{hadoopStatus.execution_status}</StatusBadge>}
        >
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            <SpecRow label="Hadoop Version" value={hadoopStatus.hadoop_version} mono />
            <SpecRow label="Execution Mode" value={hadoopStatus.execution_mode} />
            <SpecRow
              label="Cluster Topology"
              value="Single-host Hadoop Streaming (Local)"
            />
            <SpecRow label="HDFS Input Path" value={hadoopStatus.hdfs_input_path} mono />
            <SpecRow label="HDFS Output Path" value={hadoopStatus.hdfs_output_path} mono />
            <SpecRow
              label="MapReduce Status"
              badge={
                <StatusBadge variant="success">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  {hadoopStatus.execution_status}
                </StatusBadge>
              }
            />
            <SpecRow label="Mapper Script" value={hadoopStatus.mapper} mono />
            <SpecRow label="Reducer Script" value={hadoopStatus.reducer} mono />
            <SpecRow
              label="Map Input Records"
              value={formatNumber(hadoopStatus.map_input_records)}
            />
            <SpecRow
              label="Map Output Records"
              value={formatNumber(hadoopStatus.map_output_records)}
            />
            <SpecRow
              label="Reduce Input Records"
              value={formatNumber(hadoopStatus.reduce_input_records)}
            />
            <SpecRow
              label="Reduce Output Records"
              value={formatNumber(hadoopStatus.reduce_output_records)}
            />
            <SpecRow label="Mapper Tasks" value={formatNumber(hadoopStatus.mapper_tasks)} />
            <SpecRow label="Reducer Tasks" value={formatNumber(hadoopStatus.reducer_tasks)} />
          </div>
        </SectionCard>

        <SectionCard
          title="HDFS Storage Information"
          subtitle="Block allocation, replication, and DataNode health"
          action={<StatusBadge variant="success">{hdfsStatus.hdfs_status}</StatusBadge>}
        >
          <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
            <Server className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="font-semibold">Single Live DataNode ({hdfsStatus.live_datanodes} active)</p>
              <p className="mt-0.5">{hdfsStatus.datanode_note}</p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            <SpecRow
              label="Dataset Size"
              value={`${formatNumber(hdfsStatus.dataset_size_bytes)} bytes (${hdfsStatus.dataset_size_mib} MiB)`}
            />
            <SpecRow
              label="Block Size"
              value={`${hdfsStatus.block_size_label} (${formatNumber(hdfsStatus.block_size_bytes)} bytes)`}
            />
            <SpecRow label="Total Blocks" value={formatNumber(hdfsStatus.total_blocks)} />
            <SpecRow
              label="Replication Factor"
              value={`${hdfsStatus.replication_factor} (1 live DataNode)`}
            />
            <SpecRow label="Missing Blocks" value={formatNumber(hdfsStatus.missing_blocks)} />
            <SpecRow label="Corrupt Blocks" value={formatNumber(hdfsStatus.corrupt_blocks)} />
            <SpecRow
              label="Under-replicated Blocks"
              value={formatNumber(hdfsStatus.under_replicated_blocks)}
            />
            <SpecRow
              label="HDFS Status"
              badge={<StatusBadge variant="success">{hdfsStatus.hdfs_status}</StatusBadge>}
            />
          </div>
        </SectionCard>
      </div>

      {/* Streaming Command & Output Record Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard
          title="Hadoop Streaming Command"
          subtitle="Executed command producing results/part-00000"
          action={<Terminal className="h-4 w-4 text-slate-400" aria-hidden="true" />}
        >
          <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100 dark:border-slate-800">
            {hadoopStatus.streaming_command}
          </pre>

          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Reduce Output Record Breakdown ({hadoopStatus.reduce_output_records} total)
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {metricEntries.map(([prefix, count]) => (
                <div
                  key={prefix}
                  className="rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800"
                >
                  <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {prefix}
                  </p>
                  <p className="mt-0.5 text-base font-semibold tabular-nums">{count}</p>
                </div>
              ))}
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="HDFS Block Allocation Map"
          subtitle={`${hdfsStatus.total_blocks} blocks of ${hdfsStatus.block_size_label} storing ${formatNumber(hdfsStatus.dataset_size_bytes)} bytes`}
          action={<HardDrive className="h-4 w-4 text-slate-400" aria-hidden="true" />}
        >
          <div className="space-y-3">
            {hdfsStatus.blocks.map((blk) => (
              <div
                key={blk.block_id}
                className="rounded-lg border border-slate-200 p-3 dark:border-slate-800"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                    {blk.block_id}
                  </span>
                  <span className="text-slate-500 tabular-nums dark:text-slate-400">
                    {formatNumber(blk.size_bytes)} bytes ({blk.utilization_percent}%) • RF{' '}
                    {blk.replication}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500"
                    style={{ width: `${blk.utilization_percent}%` }}
                  />
                </div>
                <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <Cpu className="h-3 w-3" aria-hidden="true" />
                  DataNode: {blk.datanode}
                </p>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  )
}
