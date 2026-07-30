import { ArrowRight, Laptop, ShieldCheck, Smartphone } from "lucide-react";

export function ManualTransferGuide() {
  return (
    <div className="manual-transfer-guide">
      <div className="transfer-device-flow" aria-hidden="true"><Laptop size={21} /><ArrowRight size={17} /><Smartphone size={21} /></div>
      <div>
        <h3>手动跨设备迁移</h3>
        <ol>
          <li>在内容最新的设备导出 ZIP；</li>
          <li>通过隔空投送、网盘或文件工具传到另一台设备；</li>
          <li>在新设备选择“清空后导入”，完整恢复文字与录音；</li>
          <li>再次换设备时，从最新设备重新导出。</li>
        </ol>
        <p><ShieldCheck size={15} />这不是自动同步。反复“合并导入”可能产生重复内容，整机迁移建议使用“清空后导入”。</p>
      </div>
    </div>
  );
}
