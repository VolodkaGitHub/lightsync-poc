"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/research";
import { NoBreakTimes } from "@/components/no-break-times";

export function TeacherMessage({ template }: { template: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(template);
      setCopied(true);
      toast.success("Повідомлення скопійовано");
      track("message_copied");
    } catch {
      toast.error("Не вдалося скопіювати. Виділіть текст вручну.");
    }
  };

  if (!open) {
    return (
      <Button variant="link" size="sm" className="mt-1 h-auto px-0" onClick={() => setOpen(true)}>
        Показати шаблон повідомлення
      </Button>
    );
  }

  return (
    <div className="mt-2 space-y-2 rounded-lg bg-muted p-3">
      <p className="text-sm leading-relaxed" data-testid="teacher-message">
        <NoBreakTimes text={template} />
      </p>
      <Button size="sm" variant="outline" onClick={copy}>
        {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
        {copied ? "Скопійовано" : "Скопіювати"}
      </Button>
    </div>
  );
}
