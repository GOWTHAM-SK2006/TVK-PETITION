"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FileUp, FileText, Trash2, AlertCircle, Save, Send } from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Primitives";
import { Toast } from "@/components/ui/Feedback";

const petitionSchema = z.object({
  received_date: z.string().min(1, "Received date is mandatory"),
  received_location: z.string().optional(),
  received_by_name: z.string().optional(),
  petition_source: z.string().default("IN_PERSON_OFFICE"),
  category_id: z.string().optional(),
  department_id: z.string().min(1, "Department is mandatory"),
  subject: z.string().min(3, "Petition subject is mandatory (min 3 characters)").max(255),
  description: z.string().min(5, "Detailed description is required"),
  priority: z.enum(["NORMAL", "HIGH", "URGENT", "CRITICAL"]),
  requires_field_verification: z.boolean().default(true),
  // Citizen info
  full_name: z.string().min(2, "Citizen full name is mandatory"),
  mobile: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  alternate_mobile: z.string().optional(),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  door_number: z.string().optional(),
  street: z.string().optional(),
  village_town: z.string().optional(),
  taluk_name: z.string().optional(),
  district_id: z.string().optional(),
  constituency_id: z.string().optional(),
  pincode: z.string().optional(),
});

type FormValues = z.infer<typeof petitionSchema>;

interface Option {
  id: string;
  name_en: string;
  name_ta: string;
  district_id?: string;
}

export function PetitionForm() {
  const { t, lang } = useLanguage();
  const router = useRouter();
  const [departments, setDepartments] = useState<Option[]>([]);
  const [categories, setCategories] = useState<Option[]>([]);
  const [districts, setDistricts] = useState<Option[]>([]);
  const [constituencies, setConstituencies] = useState<Option[]>([]);
  const [originalScan, setOriginalScan] = useState<File | null>(null);
  const [supportingFiles, setSupportingFiles] = useState<File[]>([]);
  const [scanPreviewUrl, setScanPreviewUrl] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [submittingMode, setSubmittingMode] = useState<"submit" | "draft" | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(petitionSchema),
    defaultValues: {
      received_date: new Date().toISOString().split("T")[0],
      petition_source: "IN_PERSON_OFFICE",
      priority: "NORMAL",
      requires_field_verification: true,
    },
  });

  const selectedDistrict = watch("district_id");

  useEffect(() => {
    Promise.all([
      api.get("/departments"),
      api.get("/categories"),
      api.get("/geography/districts"),
      api.get("/geography/constituencies"),
    ])
      .then(([d, c, dist, cons]) => {
        setDepartments(d.data || []);
        setCategories(c.data || []);
        setDistricts(dist.data || []);
        setConstituencies(cons.data || []);
      })
      .catch(() => {});
  }, []);

  const filteredConstituencies = selectedDistrict
    ? constituencies.filter((c) => c.district_id === selectedDistrict)
    : constituencies;

  const handleOriginalScanChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setScanError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setScanError("File exceeds 15 MB limit.");
      return;
    }
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (!["pdf", "jpg", "jpeg", "png"].includes(ext)) {
      setScanError("Original letter must be PDF, JPG, JPEG, or PNG.");
      return;
    }
    setOriginalScan(file);
    if (file.type.startsWith("image/")) {
      setScanPreviewUrl(URL.createObjectURL(file));
    } else {
      setScanPreviewUrl(null);
    }
  };

  const handleSupportingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setSupportingFiles((prev) => [...prev, ...files.filter((f) => f.size <= 15 * 1024 * 1024)]);
  };

  const onSave = async (values: FormValues, asDraft: boolean) => {
    if (!asDraft && !originalScan) {
      setScanError("Original scanned physical petition letter (PDF/JPG/PNG) is mandatory before submission.");
      return;
    }
    setSubmittingMode(asDraft ? "draft" : "submit");
    try {
      const res = await api.post("/petitions", {
        citizen: {
          full_name: values.full_name,
          mobile: values.mobile,
          alternate_mobile: values.alternate_mobile || undefined,
          email: values.email || undefined,
          door_number: values.door_number || undefined,
          street: values.street || undefined,
          village_town: values.village_town || undefined,
          taluk_name: values.taluk_name || undefined,
          district_id: values.district_id || undefined,
          constituency_id: values.constituency_id || undefined,
          pincode: values.pincode || undefined,
        },
        category_id: values.category_id || undefined,
        department_id: values.department_id,
        district_id: values.district_id || undefined,
        constituency_id: values.constituency_id || undefined,
        subject: values.subject,
        description: values.description,
        received_date: values.received_date,
        received_location: values.received_location || undefined,
        received_by_name: values.received_by_name || undefined,
        petition_source: values.petition_source,
        priority: values.priority,
        requires_field_verification: values.requires_field_verification,
        save_as_draft: asDraft,
      });

      const petitionId = res.data.id;
      const refNo = res.data.reference_no;

      if (originalScan) {
        const fd = new FormData();
        fd.append("petition_id", petitionId);
        fd.append("document_type", "ORIGINAL_PETITION");
        fd.append("description", "Original scanned physical citizen letter");
        fd.append("file", originalScan);
        await api.post("/documents/upload", fd);
      }

      for (const file of supportingFiles) {
        const fd = new FormData();
        fd.append("petition_id", petitionId);
        fd.append("document_type", file.type.startsWith("image/") ? "FIELD_VERIFICATION_PHOTO" : "SUPPORTING_DOCUMENT");
        fd.append("file", file);
        await api.post("/documents/upload", fd);
      }

      setToast({ msg: `Petition ${refNo} ${asDraft ? "saved as draft" : "registered"} successfully!`, type: "success" });
      setTimeout(() => router.push(`/petitions/${petitionId}`), 700);
    } catch (err) {
      setToast({ msg: getApiErrorMessage(err), type: "error" });
    } finally {
      setSubmittingMode(null);
    }
  };

  const inputCls =
    "w-full rounded-xl border border-tvk-border bg-white px-3.5 py-2.5 text-sm text-tvk-text placeholder:text-tvk-muted/70 focus:border-tvk-red focus:outline-none focus:ring-2 focus:ring-tvk-red/15";
  const labelCls = "block text-xs font-semibold text-tvk-text mb-1.5";
  const errCls = "text-[11px] text-red-600 mt-1 flex items-center gap-1";

  return (
    <form className="space-y-6">
      <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
        <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
        <p>
          <strong>Authorized Staff Registration Only:</strong> Enter details transcribed from the physical citizen letter and attach the scanned original document. A unique reference ID (e.g., <code>TVK-2026-00001</code>) will be generated automatically.
        </p>
      </div>

      {/* Section 1: Petition Information */}
      <Card>
        <CardHeader>
          <h2 className="text-sm font-bold text-tvk-red">1. Petition Information</h2>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Received Date *</label>
            <input type="date" {...register("received_date")} className={inputCls} />
            {errors.received_date && <p className={errCls}>{errors.received_date.message}</p>}
          </div>
          <div>
            <label className={labelCls}>Received Location</label>
            <input type="text" placeholder="e.g., District Office, Mylapore" {...register("received_location")} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Received By</label>
            <input type="text" placeholder="Authorized staff name" {...register("received_by_name")} className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>Petition Source</label>
            <select {...register("petition_source")} className={inputCls}>
              <option value="IN_PERSON_OFFICE">In-Person Party Office</option>
              <option value="CONSTITUENCY_CAMP">Constituency Grievance Camp</option>
              <option value="POSTAL_LETTER">Postal Letter / Courier</option>
              <option value="PUBLIC_MEETING">Public Outreach Event</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Category</label>
            <select {...register("category_id")} className={inputCls}>
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{lang === "ta" ? c.name_ta : c.name_en}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Department / Desk *</label>
            <select {...register("department_id")} className={inputCls}>
              <option value="">Select Department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{lang === "ta" ? d.name_ta : d.name_en}</option>
              ))}
            </select>
            {errors.department_id && <p className={errCls}>{errors.department_id.message}</p>}
          </div>

          <div className="md:col-span-2">
            <label className={labelCls}>Petition Subject *</label>
            <input type="text" placeholder="Concise summary of citizen grievance" {...register("subject")} className={inputCls} />
            {errors.subject && <p className={errCls}>{errors.subject.message}</p>}
          </div>
          <div>
            <label className={labelCls}>Priority *</label>
            <select {...register("priority")} className={inputCls}>
              <option value="NORMAL">Normal (15d default SLA)</option>
              <option value="HIGH">High (7d default SLA)</option>
              <option value="URGENT">Urgent (3d default SLA)</option>
              <option value="CRITICAL">Critical (1d default SLA)</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label className={labelCls}>Detailed Description *</label>
            <textarea rows={4} placeholder="Full details from the physical citizen petition letter..." {...register("description")} className={inputCls} />
            {errors.description && <p className={errCls}>{errors.description.message}</p>}
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <input id="req_fv" type="checkbox" {...register("requires_field_verification")} className="h-4 w-4 rounded border-tvk-border text-tvk-red focus:ring-tvk-red" />
            <label htmlFor="req_fv" className="text-xs font-medium text-tvk-text">
              Requires Party Member Field Verification before forwarding to external/concerned department
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Section 2: Citizen Information */}
      <Card>
        <CardHeader>
          <h2 className="text-sm font-bold text-tvk-red">2. Citizen Information</h2>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Full Name *</label>
            <input type="text" placeholder="Citizen full name" {...register("full_name")} className={inputCls} />
            {errors.full_name && <p className={errCls}>{errors.full_name.message}</p>}
          </div>
          <div>
            <label className={labelCls}>Mobile Number *</label>
            <input type="tel" placeholder="10-digit mobile number" {...register("mobile")} className={inputCls} />
            {errors.mobile && <p className={errCls}>{errors.mobile.message}</p>}
          </div>
          <div>
            <label className={labelCls}>Alternate Mobile</label>
            <input type="tel" placeholder="Optional alternate number" {...register("alternate_mobile")} className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>Email Address (Optional)</label>
            <input type="email" placeholder="citizen@example.com" {...register("email")} className={inputCls} />
            {errors.email && <p className={errCls}>{errors.email.message}</p>}
          </div>
          <div>
            <label className={labelCls}>Door Number</label>
            <input type="text" placeholder="No. 12/4" {...register("door_number")} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Street</label>
            <input type="text" placeholder="Street name" {...register("street")} className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>Village / Town</label>
            <input type="text" placeholder="Locality / village / ward" {...register("village_town")} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Taluk</label>
            <input type="text" placeholder="Taluk name" {...register("taluk_name")} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Pincode</label>
            <input type="text" placeholder="600028" maxLength={6} {...register("pincode")} className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>District</label>
            <select {...register("district_id")} className={inputCls}>
              <option value="">Select District</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>{lang === "ta" ? d.name_ta : d.name_en}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Constituency</label>
            <select {...register("constituency_id")} className={inputCls}>
              <option value="">Select Constituency</option>
              {filteredConstituencies.map((c) => (
                <option key={c.id} value={c.id}>{lang === "ta" ? c.name_ta : c.name_en}</option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Section 3: Scanned Documents */}
      <Card>
        <CardHeader>
          <h2 className="text-sm font-bold text-tvk-red">3. Document Uploads (Private Storage)</h2>
        </CardHeader>
        <CardContent className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <label className={labelCls}>Original Scanned Petition Letter (PDF / JPG / PNG) *</label>
            <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-tvk-red/30 bg-tvk-bg/50 px-4 py-7 text-center cursor-pointer hover:bg-red-50/40 transition">
              <FileUp className="h-7 w-7 text-tvk-red mb-2" />
              <span className="text-xs font-semibold text-tvk-text">
                {originalScan ? originalScan.name : "Click to upload scanned original petition"}
              </span>
              <span className="text-[11px] text-tvk-muted mt-1">PDF, JPG, JPEG, PNG — Max 15 MB</span>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleOriginalScanChange} className="hidden" />
            </label>
            {scanError && <p className={errCls}>{scanError}</p>}
            {scanPreviewUrl && (
              <div className="mt-3 rounded-xl overflow-hidden border border-tvk-border bg-white p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={scanPreviewUrl} alt="Scanned Petition Preview" className="max-h-56 w-full object-contain rounded-lg" />
              </div>
            )}
            {originalScan && !scanPreviewUrl && (
              <div className="mt-3 flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                <FileText className="h-4 w-4 text-emerald-700" />
                <span className="truncate flex-1">{originalScan.name}</span>
                <button type="button" onClick={() => setOriginalScan(null)} className="text-red-600 hover:text-red-800">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <div>
            <label className={labelCls}>Supporting Documents / Photographs (Optional)</label>
            <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-tvk-border bg-tvk-bg/40 px-4 py-7 text-center cursor-pointer hover:bg-tvk-bg transition">
              <FileUp className="h-7 w-7 text-tvk-muted mb-2" />
              <span className="text-xs font-semibold text-tvk-text">Add supporting files, ID copies, or photos</span>
              <span className="text-[11px] text-tvk-muted mt-1">PDF, JPG, PNG, DOCX — Max 15 MB each</span>
              <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.docx" onChange={handleSupportingChange} className="hidden" />
            </label>
            {supportingFiles.length > 0 && (
              <ul className="mt-3 space-y-2">
                {supportingFiles.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-tvk-bg border border-tvk-border text-xs">
                    <span className="truncate">{f.name}</span>
                    <button
                      type="button"
                      onClick={() => setSupportingFiles((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button type="button" variant="secondary" onClick={() => router.back()}>
          {t("cancel")}
        </Button>
        <Button
          type="button"
          variant="outline"
          loading={submittingMode === "draft"}
          onClick={handleSubmit((vals) => onSave(vals, true))}
        >
          <Save className="h-4 w-4" />
          {t("saveDraft")}
        </Button>
        <Button
          type="button"
          variant="primary"
          size="lg"
          loading={submittingMode === "submit"}
          onClick={handleSubmit((vals) => onSave(vals, false))}
        >
          <Send className="h-4 w-4" />
          Register Petition
        </Button>
      </div>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </form>
  );
}
