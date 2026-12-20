"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { PlugZap } from "lucide-react";
import { Suspense, useRef, useState } from "react";
import { ConnectionFields, useConnectionForm } from "@/components/forms/connection-form";
import { focusFirstInvalid } from "@/components/onboarding/form-bits";
import { PageHeader } from "@/components/layout/app-shell";
import { Button, LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, Notice, PageSkeleton } from "@/components/ui/feedback";
import { toast } from "@/components/ui/toast";
import { isDemoEnabledUtility } from "@/lib/data/fixtures";
import { useBusinessScope } from "@/lib/data/selectors";
import { useAppStore } from "@/lib/data/store";
import type { ConnectionDraft } from "@/lib/validation";

function NewConnection() {
  const router = useRouter();
  const params = useSearchParams();
  const { business, sites, connections } = useBusinessScope();
  const completed = useAppStore((s) => s.onboarding.completed);
  const add = useAppStore((s) => s.addConnection);
  const startExchange = useAppStore((s) => s.startExchange);
  const preselect = params.get("site") ?? "";
  const [draft, setDraft] = useState<ConnectionDraft>({
    utility: "",
    reference: "",
    connectionType: "",
    siteId: sites.some((s) => s.id === preselect) ? preselect : sites[0]?.id ?? "",
    sanctionedLoad: "",
    sanctionedLoadUnit: "kVA",
  });
  const { errors, touched, setTouched, valid } = useConnectionForm(draft, { existingHashes: connections.map((c) => c.referenceHash) });
  const [submitted, setSubmitted] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  if (!business || !sites.length) {
    return (
      <>
        <PageHeader title="Add a connection" back="/connections" />
        <EmptyState icon={PlugZap} title="Add a site first" action={<LinkButton href="/connections/new-site">Add a site</LinkButton>}>
          Every electricity connection belongs to a site.
        </EmptyState>
      </>
    );
  }

  if (savedId) {
    const enabled = isDemoEnabledUtility(draft.utility);
    return (
      <>
        <PageHeader title="Connection saved" back="/connections" />
        <Notice tone="success" title="Saved and masked" role="status">
          {enabled ? "Next, confirm your authority and run the verified exchange for this connection." : "This utility isn't enabled in the demo, so data can only come from bills."}
        </Notice>
        <div className="mt-5 space-y-3">
          {enabled && completed ? (
            <Button
              block
              onClick={() => {
                startExchange(savedId);
                router.push("/onboarding/authority");
              }}
            >
              Connect &amp; verify now
            </Button>
          ) : null}
          <LinkButton href={`/connections/${savedId}`} variant="secondary" block>
            View connection
          </LinkButton>
          <Link href="/connections" className="block py-2 text-center text-[14px] font-medium text-primary-pressed">
            Back to connections
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Add a connection" subtitle="Use the details from a recent bill for the site." back="/connections" />
      <Card>
        <form
          ref={formRef}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
            if (!valid) return focusFirstInvalid(formRef.current);
            const id = add(draft);
            toast("Connection added");
            setSavedId(id);
          }}
        >
          <ConnectionFields draft={draft} onChange={(p) => setDraft((d) => ({ ...d, ...p }))} errors={errors} touched={touched} setTouched={setTouched} submitted={submitted} sites={sites} />
          <Button type="submit" block disabled={!valid} className="mt-6">
            Save connection
          </Button>
        </form>
      </Card>
    </>
  );
}

export default function NewConnectionPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewConnection />
    </Suspense>
  );
}
