import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BeToolWorkbench } from "@/components/betool/BeToolWorkbench";
import { decodeBase64, decodeUrl, encodeBase64, encodeUrl } from "@/components/betool/basic-tools";

function enter(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

describe("高频编码工具工作区", () => {
  it("长文本跨字节分块后仍可完整往返", () => {
    const source = "\uFEFF" + "小站🧰 +/%\n".repeat(32768);
    const encoded = encodeBase64(source);
    expect(encoded).toBe(Buffer.from(source).toString("base64"));
    expect(decodeBase64(encoded)).toBe(source);
    expect(decodeUrl(encodeUrl(source))).toBe(source);
    expect(() => decodeUrl(encodeUrl(source) + "%")).toThrow("有效的 URL 编码");
  });

  it("区分无填充、错误填充和非法 UTF-8，拒绝无效 URL 字符", () => {
    expect(decodeBase64(" Y\nQ ")).toBe("a");
    expect(decodeBase64("YQ==")).toBe("a");
    for (const input of ["YQ=", "A", "/w==", "  "]) {
      expect(() => decodeBase64(input)).toThrow("有效的 UTF-8 Base64");
    }
    expect(() => encodeUrl("\uD800")).toThrow("无效字符");
    expect(() => encodeUrl("")).toThrow("请输入要处理的文本");
    expect(() => decodeUrl("")).toThrow("请输入要处理的文本");
  });

  it("可以往返处理中文 URL，并解释非法编码", () => {
    render(<BeToolWorkbench tool="urlencode" />);
    enter("待处理的文本", "https://例子.cn/搜索?q=中文");
    fireEvent.click(screen.getByRole("button", { name: "UrlEncode编码" }));
    const result = screen.getByLabelText("处理结果");
    expect(result).toHaveValue("https%3A%2F%2F%E4%BE%8B%E5%AD%90.cn%2F%E6%90%9C%E7%B4%A2%3Fq%3D%E4%B8%AD%E6%96%87");
    enter("待处理的文本", (result as HTMLTextAreaElement).value);
    fireEvent.click(screen.getByRole("button", { name: "UrlDecode解码" }));
    expect(result).toHaveValue("https://例子.cn/搜索?q=中文");
    enter("待处理的文本", "%E0%A4%A");
    fireEvent.click(screen.getByRole("button", { name: "UrlDecode解码" }));
    expect(screen.getByRole("alert")).toHaveTextContent("有效的 URL 编码");
  });

  it("可以编码和解码中文 Base64，并拒绝空值和非法值", () => {
    render(<BeToolWorkbench tool="base64" />);
    enter("请输入要加密的文本", "你好，工具站");
    fireEvent.click(screen.getByRole("button", { name: "加密" }));
    const encoded = screen.getByLabelText("加密结果");
    expect(encoded).toHaveValue("5L2g5aW977yM5bel5YW356uZ");
    enter("请输入要解密的Base64字符串", (encoded as HTMLTextAreaElement).value);
    fireEvent.click(screen.getByRole("button", { name: "解密" }));
    expect(screen.getByLabelText("解密结果")).toHaveValue("你好，工具站");
    enter("请输入要解密的Base64字符串", "YQ");
    fireEvent.click(screen.getByRole("button", { name: "解密" }));
    expect(screen.getByLabelText("解密结果")).toHaveValue("a");
    enter("请输入要解密的Base64字符串", "***");
    fireEvent.click(screen.getByRole("button", { name: "解密" }));
    expect(screen.getByRole("alert")).toHaveTextContent("有效的 UTF-8 Base64");
    enter("请输入要加密的文本", "");
    fireEvent.click(screen.getByRole("button", { name: "加密" }));
    expect(screen.getByText("请输入要处理的文本")).toBeInTheDocument();
  });

  it("生成 UUID 时限制数量并给出可复制结果", () => {
    render(<BeToolWorkbench tool="uuid" />);
    enter("生成数量", "3");
    fireEvent.click(screen.getByRole("button", { name: "生成UUID" }));
    const result = screen.getByLabelText("生成的 UUID");
    expect((result as HTMLTextAreaElement).value.split("\n")).toHaveLength(3);
    expect((result as HTMLTextAreaElement).value).toMatch(/^[0-9a-f-]+\n[0-9a-f-]+\n[0-9a-f-]+$/i);
    enter("生成数量", "101");
    fireEvent.click(screen.getByRole("button", { name: "生成UUID" }));
    expect(screen.getByRole("alert")).toHaveTextContent("1~100");
  });
});
