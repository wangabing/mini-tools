import { ClearTools } from "@/components/betool/LocalTools";
import type { Metadata } from "next";
import { getSiteUrlForPath } from "@/src/config/site";
import styles from "@/components/betool/betool-tools.module.css";

export const metadata: Metadata = { title: "隐私说明", alternates: { canonical: getSiteUrlForPath("/privacy/") } };

export default function PrivacyPage() {
  return (
    <main className={styles.workbench}>
      <h1 className={styles.panel}>隐私说明</h1>
      <div className={styles.panel}>
        <p>工具输入、上传的文件和生成的结果由浏览器在本机处理。</p>
        <p>打开视频流时，浏览器会连接该地址和播放清单指定的资源。</p>
        <h2>当前浏览器中的工具记录</h2>
        <p>本站使用 localStorage 记住最近打开的 6 个工具、收藏、JSON 缩进和图片压缩质量。记录仅包含工具标识和这两项设置，不保存输入、密钥、文件或结果。</p>
        <p>清除后，重新打开工具将使用默认设置。其他标签页里正在进行的任务不受影响。</p>
        <ClearTools />
        <p>计时器设置和游戏统计可能保存在当前浏览器。清除该站点数据即可删除。</p>
      </div>
    </main>
  );
}
