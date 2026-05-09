"use client";

import { useEffect, useMemo, useState } from "react";
import { BookmarkPlus } from "lucide-react";
import { SkyMoveLogoMark } from "@/components/SkyMoveLogoLoader";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import {
  type BookingTemplate,
  type BookingTemplateServiceType,
  type CreateBookingTemplateBody,
  createBookingTemplate,
  fetchBookingTemplates,
} from "@/lib/bookingTemplates";

export type TemplateSnapshot = {
  pickupLocation?: string;
  dropoffLocation?: string;
  vehicleType?: string;
  suggestedLabel?: string;
  /** Airport — optional */
  passengerName?: string;
  passengerPhone?: string;
  /** City-to-city — optional */
  passengers?: number | string;
  /** All three services — optional */
  note?: string;
};

function validateBookingTemplateSnapshot(
  snap: TemplateSnapshot,
  serviceType: BookingTemplateServiceType
): string | null {
  const p = (snap.pickupLocation || "").trim();
  const d = (snap.dropoffLocation || "").trim();
  const rentACar = serviceType === "rent-a-car";

  if (!p) {
    return rentACar
      ? "Select a pickup location before saving a template."
      : "Select both pickup and drop-off before saving a template.";
  }
  if (!rentACar) {
    if (!d) {
      return "Select both pickup and drop-off before saving a template.";
    }
    if (p.toLowerCase() === d.toLowerCase()) {
      return "Pickup and drop-off cannot be the same.";
    }
  }

  if (!(snap.vehicleType || "").trim()) {
    return "Select a vehicle type before saving.";
  }
  return null;
}

type Props = {
  apiBase: string;
  serviceType: BookingTemplateServiceType;
  disabled?: boolean;
  /** Current form → API body (omit label; user enters it in the dialog). */
  buildSnapshot: () => TemplateSnapshot;
  /** Return false to skip the default “Template loaded” toast (e.g. validation failed). */
  onApply: (template: BookingTemplate) => void | boolean;
  className?: string;
};

function hasToken(): boolean {
  if (typeof window === "undefined") return false;
  return !!(localStorage.getItem("token") || localStorage.getItem("authToken"));
}

export function BookingTemplateControls({
  apiBase,
  serviceType,
  disabled = false,
  buildSnapshot,
  onApply,
  className = "",
}: Props) {
  const [templates, setTemplates] = useState<BookingTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectedId, setSelectedId] = useState<string>("");

  const forService = useMemo(
    () => templates.filter((t) => t.serviceType === serviceType),
    [templates, serviceType]
  );

  const loadTemplates = async () => {
    if (!hasToken()) {
      setTemplates([]);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchBookingTemplates(apiBase);
      setTemplates(data);
    } catch {
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTemplates();
  }, [apiBase, serviceType]);

  const openSave = () => {
    const snap = buildSnapshot();
    const err = validateBookingTemplateSnapshot(snap, serviceType);
    if (err) {
      toast({ title: "Cannot save template", description: err, variant: "destructive" });
      return;
    }
    setLabel(snap.suggestedLabel?.slice(0, 80) || "");
    setSaveOpen(true);
  };

  const handleSave = async () => {
    const trimmed = label.trim();
    if (!trimmed) {
      toast({
        title: "Name required",
        description: "Enter a short name for this template.",
        variant: "destructive",
      });
      return;
    }
    const snap = buildSnapshot();
    const err = validateBookingTemplateSnapshot(snap, serviceType);
    if (err) {
      toast({ title: "Cannot save template", description: err, variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const dropTrim = (snap.dropoffLocation || "").trim();
      const body: CreateBookingTemplateBody = {
        label: trimmed,
        serviceType,
        pickupLocation: snap.pickupLocation?.trim(),
        ...(dropTrim ? { dropoffLocation: dropTrim } : {}),
        vehicleType: (snap.vehicleType || "").trim(),
        passengerName: (snap.passengerName ?? "").trim(),
        passengerPhone: (snap.passengerPhone ?? "").trim(),
        note: (snap.note ?? "").trim(),
      };
      const pax = snap.passengers;
      if (pax !== undefined && pax !== null && `${pax}`.trim() !== "") {
        const n = Number(pax);
        if (Number.isFinite(n) && n >= 0) {
          body.passengers = Math.floor(n);
        }
      }
      await createBookingTemplate(body, apiBase);
      toast({
        title: "Template saved",
        description: "You can load it anytime from this screen.",
      });
      setSaveOpen(false);
      await loadTemplates();
    } catch (e: unknown) {
      const msg =
        (e as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        "Could not save template.";
      toast({ title: "Save failed", description: msg, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const authenticated = hasToken();

  return (
    <div
      className={`rounded-xl border border-orange-100 bg-orange-50/50 p-3 space-y-3 ${className}`}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1 space-y-1.5">
          <Label className="text-xs font-semibold text-gray-700">Saved templates</Label>
          <Select
            disabled={disabled || !authenticated || loading || forService.length === 0}
            value={selectedId}
            onValueChange={(id) => {
              setSelectedId(id);
              const t = forService.find((x) => x._id === id);
              if (t) {
                const ok = onApply(t);
                if (ok !== false) {
                  toast({
                    title: "Template loaded",
                    description: t.label,
                  });
                }
              }
              setSelectedId("");
            }}
          >
            <SelectTrigger className="h-10 bg-white">
              <SelectValue
                placeholder={
                  !authenticated
                    ? "Sign in to load templates"
                    : loading
                      ? "Loading…"
                      : forService.length === 0
                        ? "No saved templates yet"
                        : "Load a saved template…"
                }
              />
            </SelectTrigger>
            <SelectContent className="z-[10000]">
              {forService.map((t) => (
                <SelectItem key={t._id} value={t._id}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0 border-orange-200 bg-white hover:bg-orange-50"
          disabled={disabled || !authenticated || saving}
          onClick={openSave}
        >
          {saving ? (
            <SkyMoveLogoMark variant="micro" />
          ) : (
            <BookmarkPlus className="h-4 w-4 mr-1.5" />
          )}
          Save as template
        </Button>
      </div>
      {!authenticated && (
        <p className="text-xs text-gray-600">Log in to save and reuse frequent bookings.</p>
      )}

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Save booking template</DialogTitle>
            <DialogDescription>
              {serviceType === "rent-a-car"
                ? "Saves pickup, optional return location, vehicle type, and optional notes. Return can match pickup or stay empty. Dates and times are not stored."
                : serviceType === "airport"
                  ? "Saves route, vehicle type, and optional passenger name, phone, and notes. Dates and times are not stored."
                  : serviceType === "city-to-city"
                    ? "Saves cities, vehicle type, optional passenger count, and notes. Dates and times are not stored."
                    : "Saves pickup, drop-off, and vehicle type so you can reload this route quickly. Dates are not stored."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="tpl-label">Template name</Label>
            <Input
              id="tpl-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Weekend Lahore–Islamabad"
              maxLength={80}
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => setSaveOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-[#f97015] hover:bg-[#e8640f]"
              onClick={() => void handleSave()}
              disabled={saving}
            >
              {saving ? <SkyMoveLogoMark variant="micro" /> : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
