"use client";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import SettingsPanel from "@/components/SettingsPanel";
import TagManager from "@/components/TagManager";
import { aiMeta, type AIMeta } from "@/lib/ai";
import { getDb } from "@/lib/local-db";
import { listTagsLocal } from "@/lib/local-repo";
import type { TagInfo } from "@/lib/types";

export default function SettingsPage() {
  const [ai, setAi] = useState<AIMeta | null>(null);
  const [counts, setCounts] = useState({ questions: 0, tags: 0, logs: 0 });
  const [tags, setTags] = useState<TagInfo[]>([]);
  const [storage, setStorage] = useState<{
    usage: number;
    quota: number;
  } | null>(null);

  const reload = useCallback(async () => {
    const db = getDb();
    const [questionCount, logCount, tagList] = await Promise.all([
      db.questions.count(),
      db.reviewLogs.count(),
      listTagsLocal(),
    ]);
    setCounts({
      questions: questionCount,
      tags: tagList.length,
      logs: logCount,
    });
    setTags(tagList);

    try {
      const estimate = await navigator.storage?.estimate?.();
      if (estimate) {
        setStorage({
          usage: estimate.usage ?? 0,
          quota: estimate.quota ?? 0,
        });
      }
    } catch {
      // 浏览器不支持时忽略
    }
  }, []);

  useEffect(() => {
    void reload();
    void aiMeta().then(setAi);
  }, [reload]);

  return (
    <div className="animate-in">
      <PageHeader title="设置" subtitle="AI、打印与数据" />
      {ai ? (
        <>
          <SettingsPanel
            initialAi={ai}
            counts={counts}
            storage={storage}
            onDataChanged={reload}
          />
          <div className="px-5">
            <TagManager initialTags={tags} onChanged={reload} />
          </div>
          <div className="h-4" />
        </>
      ) : (
        <div className="space-y-3 px-5">
          <div className="h-[200px] animate-pulse rounded-[22px] bg-paper-deep" />
          <div className="h-[180px] animate-pulse rounded-[22px] bg-paper-deep" />
        </div>
      )}
    </div>
  );
}
