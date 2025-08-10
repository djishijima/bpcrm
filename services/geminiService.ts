import { GoogleGenAI, Type, Part } from "@google/genai";
import { type OcrResult, type TransportOcrResult, type Customer, type DailyReportOcrResult, GroundingSource, type ProofreadingResult } from '../types.ts';

// Ensure API_KEY is available in the environment variables
const API_KEY = process.env.API_KEY;

if (!API_KEY) {
    console.warn("Google AI API key not found in environment variables. Using mock responses.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY || "mock_key" });

// --- Existing Functions ---

export const generateApprovalSummary = async (title: string, details: string): Promise<string> => {
  if (!API_KEY) {
    return `【AI要約 - モック】\n件名：${title}\n詳細：${details.substring(0, 100)}...`;
  }
  try {
    const prompt = `あなたは日本の印刷会社に所属する、経験豊富なビジネスアナリストです。
    この要約は、忙しい管理職が一目で申請内容を理解できるよう、簡潔かつ専門的に、箇条書きで記述してください。
    ---
    件名：${title}
    詳細：${details}
    ---
    要約：`;
    const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
    return response.text;
  } catch (error) { return "AIによる要約の生成中にエラーが発生しました。"; }
};

const fileToGenerativePart = async (file: File) => {
  const base64EncodedDataPromise = new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      if (result) resolve(result.split(',')[1]);
      else reject(new Error('File could not be read.'));
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
  return { inlineData: { data: await base64EncodedDataPromise, mimeType: file.type } };
};

export const extractReceiptInfo = async (file: File): Promise<OcrResult> => {
  if (!API_KEY) return { title: "【モック】コーヒー代", vendor_name: "【モック】スターバックス", customer_name: "【モック】株式会社ABC", application_date: "2024-07-16", amount: 880, description: "会議用コーヒー2杯", account_item_name: "会議費" };
  const imagePart = await fileToGenerativePart(file);
  const prompt = `画像（領収書または請求書）から情報を日本語で抽出しJSON形式で出力してください。
  - title: 主要な項目 (例: "飲食代")
  - vendor_name: 支払先の会社名
  - customer_name: 顧客名 (なければnull)
  - application_date: 日付を "YYYY-MM-DD" 形式で
  - amount: 合計金額(数値)
  - description: 但し書きや摘要
  - account_item_name: 最も適切な勘定科目名 (例: "消耗品費", "交通費", "会議費")`;
  const responseSchema = { type: Type.OBJECT, properties: { title: { type: Type.STRING }, vendor_name: { type: Type.STRING }, customer_name: { type: Type.STRING }, application_date: { type: Type.STRING }, amount: { type: Type.NUMBER }, description: { type: Type.STRING }, account_item_name: { type: Type.STRING } } };
  try {
    const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: { parts: [{ text: prompt }, imagePart] }, config: { responseMimeType: "application/json", responseSchema } });
    return JSON.parse(response.text);
  } catch (error) { throw new Error("AIによるレシートの読み取り中にエラーが発生しました。"); }
};

export const extractTransportInfo = async (file: File): Promise<TransportOcrResult> => {
    if (!API_KEY) return { details: [{ date: "2024-07-16", origin: "【モック】東京", destination: "新宿", method: "電車", amount: 200 }] };
    // Implementation for transport info extraction...
    return { details: [] }; // Placeholder
};

export const generateCustomerSummary = async (customer: Customer): Promise<string> => {
    if (!API_KEY) return `【AIサマリー - モック】\n・${customer.company_name}は、${customer.address}に拠点を置く企業です。`;
    // Implementation for customer summary...
    return "顧客サマリーを生成中..."; // Placeholder
};

export const proofreadText = async (text: string): Promise<ProofreadingResult> => {
  if (!API_KEY) return { correctedText: `【モック】${text}`, changes: [{ before: '誤字', after: '修正後', reason: 'これはモックの解説です。' }] };
  // Implementation for proofreading...
  return { correctedText: text, changes: [] }; // Placeholder
};

export const categorizeActivities = async (activities: string[]): Promise<{ activity: string; category: string }[]> => {
    if (!API_KEY) return activities.map(activity => ({ activity, category: '【モック】その他' }));
    // Implementation for activity categorization...
    return []; // Placeholder
};

// --- New ERP-specific AI Functions ---

export const generateKpiSummary = async (kpiName: string, data: any): Promise<string> => {
    if (!API_KEY) {
        return `**【AIによる${kpiName}サマリー】**\nこれはモックデータです。APIキーが設定されていれば、ここにデータに基づいた洞察が表示されます。`;
    }
    try {
        const prompt = `あなたは印刷会社の経営コンサルタントです。以下の${kpiName}のデータを見て、重要なポイントや傾向を箇条書きで3点にまとめてください。専門用語を避け、経営者がすぐに行動に移せるような具体的な洞察を提供してください。\n\nデータ:\n${JSON.stringify(data, null, 2)}`;
        const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
        return response.text;
    } catch (e: any) {
        return `AIサマリーの生成に失敗しました: ${e.message}`;
    }
};

export const analyzeSalesOrderRisk = async (order: any): Promise<string> => {
    if (!API_KEY) {
        return "**【AIリスク分析 - モック】**\n- 納期がタイトなため、工程の遅延に注意が必要です。\n- 特殊な用紙を使用するため、在庫と発注リードタイムを確認してください。";
    }
     try {
        const prompt = `あなたは印刷会社のベテラン生産管理者です。以下の受注データを見て、潜在的なリスク（納期遅延、コスト超過、品質問題など）を分析し、具体的な注意点を箇条書きで指摘してください。\n\n受注データ:\n${JSON.stringify(order, null, 2)}`;
        const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
        return response.text;
    } catch (e: any) {
        return `AIによるリスク分析に失敗しました: ${e.message}`;
    }
};

export const generateDunningReminder = async (invoice: any): Promise<{ subject: string; body: string }> => {
    if (!API_KEY) {
        return {
            subject: `【モック】お支払いのお願い（請求書番号: ${invoice.invoice_number}）`,
            body: `いつもお世話になっております。\n\n請求書番号: ${invoice.invoice_number} のお支払いが期限を過ぎております。\nご確認の上、ご対応いただけますと幸いです。`,
        };
    }
     try {
        const prompt = `あなたは日本の企業の経理担当者です。以下の未払い請求書の情報に基づき、丁寧かつ明確な督促メールの件名と本文を作成してください。JSON形式で { "subject": "件名", "body": "本文" } のように出力してください。\n\n請求書データ:\n${JSON.stringify(invoice, null, 2)}`;
        const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt, config: { responseMimeType: "application/json" } });
        return JSON.parse(response.text);
    } catch (e: any) {
        return { subject: 'エラー', body: `AIメール案の生成に失敗しました: ${e.message}` };
    }
};

export const suggestReorder = async (item: any): Promise<string> => {
    if (!API_KEY) {
        return `**【AI発注提案 - モック】**\n- 現在庫数が再発注点を下回っています。\n- 推奨発注量: 1000枚`;
    }
    try {
        const prompt = `あなたは印刷会社の購買担当です。以下の在庫品のデータと過去の消費傾向を考慮し、最適な発注提案をしてください。具体的な推奨発注量とその根拠を簡潔に示してください。\n\n在庫データ:\n${JSON.stringify(item, null, 2)}`;
        const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
        return response.text;
    } catch (e: any) {
        return `AIによる発注提案の生成に失敗しました: ${e.message}`;
    }
};

export const generateJobScheduleSuggestion = async (jobs: any[]): Promise<string> => {
    if (!API_KEY) {
        return `**【AIスケジュール提案 - モック】**\n1. JOB-003 (短納期)\n2. JOB-001 (通常)\n3. JOB-002 (特色インク準備待ち)`;
    }
    try {
        const prompt = `あなたは印刷工場の生産スケジューラです。以下の未処理の生産ジョブリストを、納期、機械の適性、インクや用紙の準備状況を考慮して、最も効率的な処理順序を提案してください。理由も簡潔に添えてください。\n\nジョブリスト:\n${JSON.stringify(jobs, null, 2)}`;
        const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
        return response.text;
    } catch (e: any) {
        return `AIによるスケジュール提案の生成に失敗しました: ${e.message}`;
    }
};

export const suggestGlAccount = async (description: string): Promise<string> => {
    if (!API_KEY) {
        return `【AI提案 - モック】\n勘定科目: 消耗品費 (80%), 雑費 (20%)`;
    }
    try {
        const prompt = `あなたは経理の専門家です。以下の取引内容から、最も適切と思われる勘定科目を提案してください。複数の候補がある場合は、確信度をパーセンテージで示してください。\n\n取引内容: ${description}`;
        const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
        return response.text;
    } catch (e: any) {
        return `AIによる勘定科目提案の生成に失敗しました: ${e.message}`;
    }
};

export const generateInventoryItemDescription = async (itemName: string, usage: string): Promise<string> => {
    if (!API_KEY) {
        return `【AI商品説明 - モック】\n品名: ${itemName}\n用途: ${usage}\n\nこれは高品質な印刷用紙で、主にカタログやパンフレットに使用されます。`;
    }
    try {
        const prompt = `あなたは印刷資材の専門家です。以下の品名と主な用途の情報から、在庫管理システム用の簡潔で分かりやすい商品説明文を作成してください。\n\n品名: ${itemName}\n主な用途: ${usage}`;
        const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
        return response.text;
    } catch (e: any) {
        return `AIによる商品説明の生成に失敗しました: ${e.message}`;
    }
};

// Stream functions from original file (can be extended for ERP use cases)
export async function* streamGeneratedEmail(params: any): AsyncGenerator<{ type: string; data: string | GroundingSource[] }> {
  // implementation...
  yield { type: 'subject', data: '【モック】メールの件名です' };
}
export async function* streamManuscript(params: any): AsyncGenerator<{ type: string; data: string }> {
  // implementation...
  yield { type: 'chunk', data: 'これはモックの原稿です...' };
}
export async function* streamInDesignScript(params: any): AsyncGenerator<{ type: string; data: string }> {
  // implementation...
  yield { type: 'chunk', data: '// Mock InDesign Script' };
}
export async function* streamInDesignScriptFromPrompt(prompt: string): AsyncGenerator<{ type: string; data: string }> {
  // implementation...
  yield { type: 'chunk', data: '// Mock InDesign Script' };
}
export async function* streamTranscription(params: any): AsyncGenerator<{ type: string; data: string }> {
  // implementation...
  yield { type: 'chunk', data: 'これはモックの文字起こし結果です。' };
}
export async function* streamHandwrittenTasks(params: any): AsyncGenerator<{ type: string; data: string }> {
  // implementation...
  yield { type: 'chunk', data: '### 解析サマリー\n- タスク1...' };
}
export async function* streamAutoCorrectTypesetting(params: any): AsyncGenerator<{ type: string; data: string }> {
  // implementation...
  yield { type: 'chunk', data: '### 解析サマリー\n- 修正1...' };
}