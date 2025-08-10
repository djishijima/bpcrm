import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase.ts';
import type { User as SupabaseUser } from '@supabase/auth-js';
import Card from './ui/Card.tsx';
import { type KnowledgeBaseCompletion, type User, type UserRole } from '../types.ts';
import { Input } from './ui/Form.tsx';

interface SystemUsageViewProps {
  currentUser: SupabaseUser;
  userRole: UserRole | null;
}

interface KnowledgeItem {
  id: string;
  title: string;
  content: React.ReactNode;
}

const KNOWLEDGE_ITEMS: KnowledgeItem[] = [
  // --- EXISTING ITEMS ---
  {
    id: 'draft_save_feature',
    title: '機能追加: 下書き保存機能について',
    content: (
      <div className="space-y-2">
        <p>各種申請フォーム（経費、交通費、休暇など）に「下書き保存」機能が追加されました。 入力途中の申請内容を一時的に保存し、後で編集を再開することができます。</p>
        <p><strong>保存方法:</strong> 各申請フォームの下部にある「下書き保存」ボタンをクリックします。クリックすると、入力内容が保存され、一覧画面に戻ります。</p>
        <p><strong>下書きの確認・編集:</strong> 保存した下書きは、ナビゲーションメニューの「承認」＞「申請履歴」タブに「下書き」ステータスで表示されます。「編集を再開」ボタンを押すと、入力内容が復元された状態でフォームが開き、編集を続けることができます。</p>
        <p><strong>注意点:</strong> 一度「申請を送信する」ボタンで提出した申請は、下書きに戻すことはできません。</p>
      </div>
    ),
  },
  {
    id: 'transport_duplicate_row_feature',
    title: '機能追加: 交通費申請の行複製機能',
    content: (
      <div className="space-y-2">
        <p>交通費申請フォームで、定期的な往復移動など同じ内容を複数入力する手間を省くため、「行の複製」機能が追加されました。</p>
        <p><strong>使い方:</strong> 明細表の各行の右端にある操作列の複製アイコン（書類が重なったアイコン）をクリックすると、その行の真下に同じ内容の新しい行が追加されます。</p>
      </div>
    ),
  },
  {
    id: 'expense_allocation_feature',
    title: '機能説明: 経費精算の「振分先」について',
    content: (
      <div className="space-y-2">
        <p>経費精算フォームの各明細には「振分先」を指定する項目があります。これは、その経費がどの部署やプロジェクトのコストであるかを明確にするためのものです。</p>
        <h4 className="font-semibold !mt-4">主な機能</h4>
        <div>
          <p className="mb-2"><strong>複数選択への対応:</strong><br/>一つの経費を複数の部署にまたがって計上できるよう、振分先を複数選択できるようになっています。</p>
          <p><strong>選択肢の登録方法:</strong><br/>振分先の選択肢は、「管理者設定」＞「ユーザー管理」に登録されているユーザーの「部署」情報が自動的に反映されます。新しい振分先を追加したい場合は、ユーザー管理で対象の部署を持つユーザーを登録・更新してください。</p>
        </div>
      </div>
    ),
  },
  // --- NEW ITEMS ---
  {
    id: 'budget-performance-management',
    title: '機能別 ページ構成要素: 1. 予算・実績管理',
    content: (
      <div className="space-y-4">
          <p><strong>ページの目的:</strong><br/>部門別、担当者別、全社などの単位で設定された予算と、システムに蓄積された実績データを対比し、目標達成状況を可視化・評価する。</p>
          <h4 className="font-semibold !mt-6">主な構成要素</h4>
          <ul className="list-disc list-inside space-y-2">
            <li><strong>絞り込み・表示切替機能</strong>
              <ul className="list-['-_'] list-inside ml-4">
                <li>対象期間の指定（年度、四半期、月次）</li>
                <li>表示単位の選択（全社、部門、担当者）</li>
                <li>対象項目の選択（売上、利益、受注件数など）</li>
              </ul>
            </li>
            <li><strong>サマリー表示</strong>: 選択した期間・単位での予算、実績、差異（金額・率）、達成率をカード形式や表で表示。</li>
            <li><strong>グラフ表示</strong>
              <ul className="list-['-_'] list-inside ml-4">
                  <li>予算と実績を並べた棒グラフ</li>
                  <li>達成率の推移を示す折れ線グラフ</li>
              </ul>
            </li>
            <li><strong>詳細データ表示</strong>: グラフやサマリーの元となる詳細データをテーブル形式で表示。項目例: 期間、部門名、担当者名、予算額、実績額、差異、達成率</li>
            <li><strong>機能ボタン</strong>
              <ul className="list-['-_'] list-inside ml-4">
                  <li>データのエクスポート（CSV/Excel形式）</li>
                  <li>印刷</li>
              </ul>
            </li>
          </ul>
      </div>
    ),
  },
  {
    id: 'performance-trends',
    title: '機能別 ページ構成要素: 2. 実績推移表',
    content: (
      <div className="space-y-4">
        <p><strong>ページの目的:</strong><br/>売上や利益などの主要な経営指標が、過去から現在にかけてどのように推移しているかを時系列で把握し、傾向を分析する。</p>
        <h4 className="font-semibold !mt-6">主な構成要素</h4>
        <ul className="list-disc list-inside space-y-2">
            <li><strong>絞り込み・表示切替機能</strong>
                <ul className="list-['-_'] list-inside ml-4">
                    <li>対象期間の指定（過去3年、過去12ヶ月など）</li>
                    <li>表示単位の選択（月次、四半期、年次）</li>
                    <li>比較対象の選択（前年同月比、前月比など）</li>
                </ul>
            </li>
            <li><strong>グラフ表示</strong>: 売上、利益などの推移を示す折れ線グラフや棒グラフ。複数の指標を同時に表示・比較できる機能。</li>
            <li><strong>詳細データ表示</strong>: グラフの元データをテーブル形式で表示。項目例: 年月、売上高、原価、粗利益、前年同月比</li>
            <li><strong>機能ボタン</strong>
                <ul className="list-['-_'] list-inside ml-4">
                    <li>データのエクスポート（CSV/Excel形式）</li>
                    <li>印刷</li>
                </ul>
            </li>
        </ul>
      </div>
    ),
  },
  {
    id: 'cost-estimate-analysis',
    title: '機能別 ページ構成要素: 3. 原価・見積比較分析',
    content: (
      <div className="space-y-4">
        <p><strong>ページの目的:</strong><br/>案件ごとに、見積作成時に算出した「見積原価」と、生産後に実際にかかった「実績原価」を比較し、見積精度の評価や、コスト超過の原因分析を行う。</p>
        <h4 className="font-semibold !mt-6">主な構成要素</h4>
        <ul className="list-disc list-inside space-y-2">
            <li><strong>絞り込み・検索機能</strong>
                <ul className="list-['-_'] list-inside ml-4">
                    <li>対象期間の指定</li>
                    <li>得意先、案件名、担当者での検索</li>
                    <li>原価差異の大きい順でのソート機能</li>
                </ul>
            </li>
            <li><strong>一覧表示</strong>: テーブル形式で案件ごとの比較結果を表示。項目例: 受注番号、案件名、得意先名、見積原価合計、実績原価合計、差異（金額・率）。差異が大きい案件は色付けなどでハイライト表示。</li>
            <li><strong>詳細表示（ドリルダウン）</strong>: 一覧から案件を選択すると、原価の内訳（材料費、外注費、各工程の作業費など）を詳細に比較表示。</li>
            <li><strong>機能ボタン</strong>: データのエクスポート（CSV/Excel形式）</li>
        </ul>
      </div>
    ),
  },
  {
    id: 'approval-management',
    title: '機能別 ページ構成要素: 4. 承認管理',
    content: (
      <div className="space-y-4">
        <p><strong>ページの目的:</strong><br/>各種申請（見積、発注、経費精算など）に対する承認プロセスを電子化し、迅速化とペーパーレス化を実現する。誰が何を承認すべきかを明確にし、プロセスの可視化と統制を行う。</p>
        <h4 className="font-semibold !mt-6">主な構成要素</h4>
        <ul className="list-disc list-inside space-y-2">
          <li><strong>承認トレイ（自分が承認する画面）</strong>
            <ul className="list-['-_'] list-inside ml-4">
              <li>タブ切替: 「承認待ち」「承認済み」「差し戻し」「完了」</li>
              <li>一覧表示項目: 申請種別、件名、申請者、申請日時、金額</li>
              <li>詳細表示: 申請内容の詳細（見積書PDFや経費精算の明細など）を確認できる。</li>
              <li>操作ボタン: 「承認」「否認（差し戻し）」。差し戻し時には理由をコメント入力。</li>
            </ul>
          </li>
          <li><strong>申請一覧（自分が申請した画面）</strong>
            <ul className="list-['-_'] list-inside ml-4">
              <li>タブ切替: 「申請中」「差し戻し」「完了」</li>
              <li>一覧表示項目: 申請種別、件名、現在の承認者、ステータス</li>
              <li>操作ボタン: 「申請取り下げ」</li>
            </ul>
          </li>
          <li><strong>承認ルート設定（管理者向け）</strong>
            <ul className="list-['-_'] list-inside ml-4">
              <li>承認ルートの一覧表示（ルート名、対象申請、説明）</li>
              <li>ルート作成・編集画面:
                <ul className="list-['--*'] list-inside ml-4">
                    <li>承認ステップの追加・削除（例: 第1承認者 -&gt; 第2承認者）</li>
                    <li>承認者の設定（役職指定、個人指定）</li>
                    <li>条件分岐