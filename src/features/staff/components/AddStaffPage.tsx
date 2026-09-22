import React, { useState, useCallback } from "react";
import { useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Save,
  X,
  User,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  Wrench,
  Clock,
  Wallet,
  IndianRupee,
  FileUp,
  FileText,
  Plus,
  Calendar,
  Award,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { StaffRow, UploadedDoc } from "@/types/staff.types";
import {
  DEFAULT_DESIGNATIONS,
  PRESET_SKILLS,
  DOC_TYPES,
} from "@/types/staff.types";

export function AddStaffPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State - Personal Info
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  // Role & Designation
  const [staffType, setStaffType] = useState<"Field Agent" | "Office Staff">("Field Agent");
  const [designation, setDesignation] = useState<string>("Field Service Agent");
  const [joinDate, setJoinDate] = useState<string>(() => new Date().toISOString().split("T")[0]);
  const [experience, setExperience] = useState<string>("");

  // Compensation
  const [baseSalary, setBaseSalary] = useState<string>("25000");

  // Shift & Roster
  const [shiftStart, setShiftStart] = useState<string>("09:00");
  const [shiftEnd, setShiftEnd] = useState<string>("18:00");
  const [workingHours, setWorkingHours] = useState<string>("8");
  const [weekOffs, setWeekOffs] = useState<string>("4");

  // Skills
  const [skills, setSkills] = useState<string[]>(["RO Systems", "HVAC L2"]);
  const [newSkillText, setNewSkillText] = useState("");

  // Documents
  const [docTypeInput, setDocTypeInput] = useState<string>("Aadhaar Card");
  const [docs, setDocs] = useState<UploadedDoc[]>([]);

  // Skill Handlers
  const handleAddSkill = useCallback(
    (skillToAdd?: string) => {
      const skill = (skillToAdd || newSkillText).trim();
      if (!skill) return;
      if (skills.some((s) => s.toLowerCase() === skill.toLowerCase())) {
        toast.info(`"${skill}" is already added.`);
        if (!skillToAdd) setNewSkillText("");
        return;
      }
      setSkills((prev) => [...prev, skill]);
      if (!skillToAdd) setNewSkillText("");
    },
    [newSkillText, skills]
  );

  const handleRemoveSkill = useCallback((skillToRemove: string) => {
    setSkills((prev) => prev.filter((s) => s !== skillToRemove));
  }, []);

  // Document Upload Handlers
  const handleFileUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        const newDocs: UploadedDoc[] = [];
        for (let i = 0; i < e.target.files.length; i++) {
          const file = e.target.files[i];
          const sizeStr =
            file.size > 1024 * 1024
              ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
              : `${Math.round(file.size / 1024)} KB`;

          newDocs.push({
            type: docTypeInput,
            name: file.name,
            size: sizeStr,
          });
        }
        setDocs((prev) => [...prev, ...newDocs]);
        toast.success(`Attached ${e.target.files.length} document(s) successfully!`);
        e.target.value = "";
      }
    },
    [docTypeInput]
  );

  const handleDeleteDoc = useCallback((index: number) => {
    setDocs((prev) => prev.filter((_, i) => i !== index));
  }, []);

  // Form Submission
  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();

      if (!name.trim()) {
        toast.error("Staff Member Name is required");
        return;
      }

      if (!phone.trim()) {
        toast.error("Phone number is required");
        return;
      }

      if (skills.length === 0) {
        toast.error("Please add at least one expertise skill");
        return;
      }

      setIsSubmitting(true);

    try {
      // Load existing staff
      let existingStaff: StaffRow[] = [];
      if (typeof window !== "undefined") {
        const saved = localStorage.getItem("staff_list_data");
        if (saved) {
          try {
            existingStaff = JSON.parse(saved);
          } catch {
            existingStaff = [];
          }
        }
      }

      const newId = `S-${String(existingStaff.length + 1).padStart(2, "0")}`;
      const defaultDate = joinDate.trim() || new Date().toISOString().split("T")[0];

      const newStaffItem: StaffRow = {
        id: newId,
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || `${name.toLowerCase().replace(/\s+/g, "")}@synergy.com`,
        designation: designation.trim() || "Field Service Agent",
        staffType: staffType,
        zone: "Bengaluru South",
        skills: skills,
        jobs: 0,
        sla: 100,
        rating: 5.0,
        status: "Available",
        joinDate: defaultDate,
        experience: experience ? `${experience} Years` : undefined,
        baseSalary: Number(baseSalary) || 20000,
        shiftStart: shiftStart.trim() || undefined,
        shiftEnd: shiftEnd.trim() || undefined,
        workingHours: workingHours ? Number(workingHours) : undefined,
        weekOffs: weekOffs ? Number(weekOffs) : undefined,
        documents: docs,
        emergencyPhone: emergencyPhone.trim() || undefined,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
        cashCollections: staffType === "Field Agent" ? [] : undefined,
        salesDeals:
          staffType === "Office Staff" && designation.toLowerCase().includes("sales")
            ? []
            : undefined,
        adminTasks:
          staffType === "Office Staff" && !designation.toLowerCase().includes("sales")
            ? []
            : undefined,
        fieldServices: staffType === "Field Agent" ? [] : undefined,
        leaves: [],
        payments: [],
      };

      const updatedList = [...existingStaff, newStaffItem];
      localStorage.setItem("staff_list_data", JSON.stringify(updatedList));

      toast.success(`Staff Member "${name.trim()}" created successfully!`);
      router.navigate({ to: "/staff-list" });
    } catch (err) {
      console.error(err);
      toast.error("Failed to create staff member. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }, [
    name,
    phone,
    email,
    emergencyPhone,
    address,
    notes,
    staffType,
    designation,
    joinDate,
    experience,
    baseSalary,
    shiftStart,
    shiftEnd,
    workingHours,
    weekOffs,
    skills,
    docs,
    router,
  ]);

  return (
    <AppShell>
      <div className="flex flex-col gap-6 max-w-5xl mx-auto px-4 py-4">
        {/* Top Header Card */}
        <div className="rounded-xl border bg-card p-4 shadow-[var(--shadow-elegant)] border-border/70 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-9 w-9 rounded-full bg-background hover:bg-muted text-muted-foreground hover:text-foreground shadow-none"
              onClick={() => router.navigate({ to: "/staff-list" })}
              aria-label="Back to staff list"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground">
                Add New Staff Member
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Register a field technician, sales engineer, or office staff with role, roster, compensation, and KYC verification.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.navigate({ to: "/staff-list" })}
              className="h-9 px-4 text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="h-9 px-5 text-xs font-semibold gap-1.5 shadow-sm"
            >
              <Save className="h-4 w-4" />
              {isSubmitting ? "Saving..." : "Save Staff"}
            </Button>
          </div>
        </div>

        {/* Main Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 1. Basic Profile Card */}
          <div className="rounded-xl border bg-card p-6 shadow-[var(--shadow-elegant)] border-border/70 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-border/50 text-foreground font-bold text-sm">
              <User className="h-4 w-4 text-primary" />
              <span>Personal & Contact Information</span>
            </div>

            <div className="space-y-4 pt-1">
              {/* Row 1: Full Name & Phone */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                    Staff Member Full Name <span className="text-destructive font-bold">*</span>
                  </Label>
                  <Input
                    placeholder="e.g. Arjun Reddy, Priya Sharma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-10 text-sm bg-background"
                    required
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                    <Phone className="h-3.5 w-3.5 text-primary" />
                    <span>Primary Phone Number</span> <span className="text-destructive font-bold">*</span>
                  </Label>
                  <Input
                    placeholder="+91 98450 xxxxx"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-10 text-sm bg-background"
                    required
                  />
                </div>
              </div>

              {/* Row 2: Email & Emergency Contact */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                    <Mail className="h-3.5 w-3.5 text-primary" />
                    <span>Email Address (Optional)</span>
                  </Label>
                  <Input
                    type="email"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-10 text-sm bg-background"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                    <Phone className="h-3.5 w-3.5 text-amber-500" />
                    <span>Emergency Contact Number</span>
                  </Label>
                  <Input
                    placeholder="e.g. +91 99000 12345 (Family / Guardian)"
                    value={emergencyPhone}
                    onChange={(e) => setEmergencyPhone(e.target.value)}
                    className="h-10 text-sm bg-background"
                  />
                </div>
              </div>

              {/* Row 3: Address */}
              <div>
                <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  <span>Residential / Permanent Address</span>
                </Label>
                <Input
                  placeholder="Door No, Street, Landmark, Area, City, Pincode"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="h-10 text-sm bg-background"
                />
              </div>

              {/* Row 4: Notes / Description */}
              <div>
                <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                  <FileText className="h-3.5 w-3.5 text-primary" />
                  <span>Notes / Description Note</span>
                </Label>
                <Textarea
                  placeholder="Add any internal remarks, background notes, or special instructions about this staff member..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="text-sm bg-background resize-none"
                />
              </div>
            </div>
          </div>

          {/* 2. Role & Designation */}
          <div className="rounded-xl border bg-card p-6 shadow-[var(--shadow-elegant)] border-border/70 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-border/50 text-foreground font-bold text-sm">
              <Briefcase className="h-4 w-4 text-primary" />
              <span>Role & Designation Assignment</span>
            </div>

            <div className="space-y-4 pt-1">
              {/* Row 1: Staff Type & Designation */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                    Staff Type <span className="text-destructive font-bold">*</span>
                  </Label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setStaffType("Field Agent")}
                      className={cn(
                        "h-10 rounded-lg border text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-2",
                        staffType === "Field Agent"
                          ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Wrench className="h-3.5 w-3.5" />
                      Field Agent
                    </button>
                    <button
                      type="button"
                      onClick={() => setStaffType("Office Staff")}
                      className={cn(
                        "h-10 rounded-lg border text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-2",
                        staffType === "Office Staff"
                          ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Briefcase className="h-3.5 w-3.5" />
                      Office / Sales Staff
                    </button>
                  </div>
                </div>

                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                    Role / Designation <span className="text-destructive font-bold">*</span>
                  </Label>
                  <Select value={designation} onValueChange={setDesignation}>
                    <SelectTrigger className="h-10 text-sm bg-background">
                      <SelectValue placeholder="Select Designation" />
                    </SelectTrigger>
                    <SelectContent>
                      {DEFAULT_DESIGNATIONS.map((des) => (
                        <SelectItem key={des} value={des}>
                          {des}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Row 2: Joining Date & Experience */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                    <Calendar className="h-3.5 w-3.5 text-primary" />
                    <span>Joining Date</span>
                  </Label>
                  <Input
                    type="date"
                    value={joinDate}
                    onChange={(e) => setJoinDate(e.target.value)}
                    className="h-10 text-sm bg-background"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                    <Award className="h-3.5 w-3.5 text-primary" />
                    <span>Experience (Years)</span>
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.5"
                    placeholder="e.g. 3 (in years)"
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    className="h-10 text-sm bg-background"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3. Compensation */}
          <div className="rounded-xl border bg-card p-6 shadow-[var(--shadow-elegant)] border-border/70 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-border/50 text-foreground font-bold text-sm">
              <Wallet className="h-4 w-4 text-primary" />
              <span>Compensation & Monthly Salary</span>
            </div>

            <div className="space-y-4 pt-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                    <IndianRupee className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Monthly Base Salary (₹)</span> <span className="text-destructive font-bold">*</span>
                  </Label>
                  <Input
                    type="number"
                    placeholder="25000"
                    value={baseSalary}
                    onChange={(e) => setBaseSalary(e.target.value)}
                    className="h-10 text-sm bg-background font-semibold"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 4. Shift Timings & Working Roster */}
          <div className="rounded-xl border bg-card p-6 shadow-[var(--shadow-elegant)] border-border/70 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-border/50 text-foreground font-bold text-sm">
              <Clock className="h-4 w-4 text-primary" />
              <span>Shift Timings & Working Roster</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-1">
              <div>
                <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                  Shift Start Time
                </Label>
                <Input
                  type="time"
                  value={shiftStart}
                  onChange={(e) => setShiftStart(e.target.value)}
                  className="h-10 text-sm bg-background"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                  Shift End Time
                </Label>
                <Input
                  type="time"
                  value={shiftEnd}
                  onChange={(e) => setShiftEnd(e.target.value)}
                  className="h-10 text-sm bg-background"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                  Daily Working Hours
                </Label>
                <Input
                  type="number"
                  placeholder="8"
                  value={workingHours}
                  onChange={(e) => setWorkingHours(e.target.value)}
                  className="h-10 text-sm bg-background"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                  Monthly Week Offs (Days)
                </Label>
                <Input
                  type="number"
                  placeholder="4"
                  value={weekOffs}
                  onChange={(e) => setWeekOffs(e.target.value)}
                  className="h-10 text-sm bg-background"
                />
              </div>
            </div>
          </div>

          {/* 5. Expertise Skills Matrix */}
          <div className="rounded-xl border bg-card p-6 shadow-[var(--shadow-elegant)] border-border/70 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-border/50">
              <div className="flex items-center gap-2 text-foreground font-bold text-sm">
                <Wrench className="h-4 w-4 text-primary" />
                <span>Expertise Skills Matrix</span>
                <span className="text-destructive font-bold">*</span>
              </div>
              <span className="text-xs text-muted-foreground">
                {skills.length} skill{skills.length === 1 ? "" : "s"} selected
              </span>
            </div>

            <div className="space-y-4 pt-1">
              {/* Preset Skills Quick Picker */}
              <div>
                <Label className="text-xs font-semibold text-muted-foreground mb-2 block">
                  Quick Select Suggested Skills:
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_SKILLS.map((preset) => {
                    const isSelected = skills.includes(preset);
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            handleRemoveSkill(preset);
                          } else {
                            handleAddSkill(preset);
                          }
                        }}
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-medium border transition-all cursor-pointer",
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground font-semibold shadow-2xs"
                            : "border-border bg-background hover:bg-muted text-foreground"
                        )}
                      >
                        {isSelected ? "✓ " : "+ "}
                        {preset}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Skill Input */}
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-foreground block">
                  Add Custom Skill / Domain Expertise:
                </Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Type custom skill (e.g. Inverter Repair, VRF Systems) and press Enter"
                    value={newSkillText}
                    onChange={(e) => setNewSkillText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddSkill();
                      }
                    }}
                    className="h-10 text-sm bg-background"
                  />
                  <Button
                    type="button"
                    onClick={() => handleAddSkill()}
                    className="h-10 px-4 text-xs font-semibold gap-1 shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    Add Skill
                  </Button>
                </div>
              </div>

              {/* Selected Skills Chips Display */}
              <div className="p-3 rounded-lg border bg-muted/15 min-h-[50px] flex flex-wrap items-center gap-1.5">
                {skills.length > 0 ? (
                  skills.map((s) => (
                    <Badge
                      key={s}
                      className="bg-primary text-primary-foreground gap-1.5 pr-1.5 py-1 text-xs font-semibold shadow-2xs"
                    >
                      {s}
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(s)}
                        className="hover:bg-primary-foreground/20 rounded-full h-4 w-4 flex items-center justify-center font-bold text-[10px] cursor-pointer"
                        title={`Remove ${s}`}
                      >
                        ×
                      </button>
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs italic text-muted-foreground">
                    No skills selected yet. Please select presets above or type custom skills.
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 6. Verified KYC & ID Proof Attachments */}
          <div className="rounded-xl border bg-card p-6 shadow-[var(--shadow-elegant)] border-border/70 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-border/50">
              <div className="flex items-center gap-2 text-foreground font-bold text-sm">
                <FileUp className="h-4 w-4 text-primary" />
                <span>Verified KYC & ID Proof Attachments</span>
              </div>
              {docs.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setDocs([]);
                    toast.success("All attachments cleared");
                  }}
                  className="text-xs text-destructive hover:underline font-semibold"
                >
                  Clear All ({docs.length})
                </button>
              )}
            </div>

            <div className="space-y-4 pt-1">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    Step 1: Document Type
                  </Label>
                  <Select value={docTypeInput} onValueChange={setDocTypeInput}>
                    <SelectTrigger className="h-10 text-sm bg-background">
                      <SelectValue placeholder="Select Document Type" />
                    </SelectTrigger>
                    <SelectContent>
                      {DOC_TYPES.map((dt) => (
                        <SelectItem key={dt} value={dt}>
                          {dt}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="md:col-span-2">
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    Step 2: Upload Files (Multiple Supported)
                  </Label>
                  <label className="flex items-center justify-center gap-3 border-2 border-dashed border-primary/30 rounded-lg p-3 bg-background hover:bg-primary/5 cursor-pointer transition-all text-center relative group">
                    <FileUp className="h-5 w-5 text-primary/70 group-hover:text-primary transition-colors" />
                    <div className="text-left">
                      <span className="text-xs font-bold text-foreground block">
                        Choose {docTypeInput} or ID Proofs
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        Supports PDF, PNG, JPG, JPEG (Max 10MB each)
                      </span>
                    </div>
                    <input
                      type="file"
                      multiple
                      accept="image/*,application/pdf"
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      onChange={handleFileUpload}
                    />
                  </label>
                </div>
              </div>

              {/* Uploaded Documents List */}
              {docs.length > 0 && (
                <div className="mt-3 space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                    Attached Identity Files ({docs.length}):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {docs.map((doc, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20 text-xs shadow-2xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="h-4 w-4 text-primary shrink-0" />
                          <div className="min-w-0">
                            <span className="font-bold text-foreground block truncate">
                              {doc.type}
                            </span>
                            <span className="text-[11px] text-muted-foreground truncate block">
                              {doc.name}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] font-mono bg-background px-1.5 py-0.5 rounded border text-muted-foreground">
                            {doc.size}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive cursor-pointer"
                            onClick={() => handleDeleteDoc(idx)}
                            aria-label={`Remove ${doc.name}`}
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons Footer */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.navigate({ to: "/staff-list" })}
              className="h-10 px-5 text-xs font-semibold gap-1.5"
            >
              <X className="h-4 w-4" />
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-10 px-6 text-xs font-semibold gap-1.5 bg-[#1e293b] hover:bg-[#0f172a] text-white dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90 shadow-sm"
            >
              <Save className="h-4 w-4" />
              {isSubmitting ? "Saving..." : "Save Staff Member"}
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
