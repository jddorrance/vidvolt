"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createProjectSchema, CreateProjectInput, VIDEO_TYPES, VIDEO_DURATIONS, VIDEO_TONES } from "@/lib/validations";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Info } from "lucide-react";

export function BriefForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateProjectInput>({
    resolver: zodResolver(createProjectSchema),
  });

  async function onSubmit(data: CreateProjectInput) {
    setServerError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const body = await res.json();
        setServerError(body.error ?? "Failed to submit request");
        return;
      }

      const project = await res.json();
      router.push(`/projects/${project.id}`);
      router.refresh();
    } catch {
      setServerError("Something went wrong. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Project name */}
      <Card>
        <div className="space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Project title</h3>
            <p className="mt-0.5 text-xs text-gray-500">Give this video a short, descriptive name.</p>
          </div>
          <Input
            label="Title"
            placeholder="e.g. Q4 Product Launch Video"
            error={errors.title?.message}
            {...register("title")}
          />
        </div>
      </Card>

      {/* Brief */}
      <Card>
        <div className="space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Video brief</h3>
            <p className="mt-0.5 text-xs text-gray-500">
              The more detail you provide, the better the result. This is your brief.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Video type"
              placeholder="Select a type..."
              options={VIDEO_TYPES.map((t) => ({ value: t, label: t }))}
              error={errors.brief?.videoType?.message}
              {...register("brief.videoType")}
            />
            <Select
              label="Target duration"
              placeholder="Select duration..."
              options={VIDEO_DURATIONS.map((d) => ({ value: d, label: d }))}
              error={errors.brief?.duration?.message}
              {...register("brief.duration")}
            />
          </div>

          <Select
            label="Tone"
            placeholder="Select tone..."
            options={VIDEO_TONES.map((t) => ({ value: t, label: t }))}
            error={errors.brief?.tone?.message}
            {...register("brief.tone")}
          />

          <Textarea
            label="Target audience"
            placeholder="Who is this video for? e.g. 'Marketing managers at mid-size SaaS companies'"
            rows={2}
            error={errors.brief?.targetAudience?.message}
            {...register("brief.targetAudience")}
          />

          <Textarea
            label="Key message"
            placeholder="What's the one thing viewers should take away?"
            rows={3}
            error={errors.brief?.keyMessage?.message}
            {...register("brief.keyMessage")}
          />

          <Input
            label="Reference videos (optional)"
            placeholder="https://vimeo.com/example or any YouTube/Vimeo links"
            hint="Paste links to videos that capture the style or feel you want."
            {...register("brief.references")}
          />

          <Textarea
            label="Additional notes (optional)"
            placeholder="Anything else we should know? Deadlines, brand guidelines, platforms..."
            rows={3}
            {...register("brief.additionalNotes")}
          />
        </div>
      </Card>

      {/* Info callout */}
      <div className="flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50 p-4">
        <Info className="h-4 w-4 text-brand-600 mt-0.5 shrink-0" />
        <div className="text-sm">
          <p className="font-medium text-brand-800">What happens next?</p>
          <p className="mt-0.5 text-brand-700 text-xs">
            Our team will review your brief within 1 business day and confirm the schedule. You&apos;ll get
            updates as we move through production.
          </p>
        </div>
      </div>

      {serverError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {serverError}
        </div>
      )}

      <div className="flex items-center justify-end gap-3">
        <Button type="button" variant="secondary" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          Submit video request
        </Button>
      </div>
    </form>
  );
}
