import React, { useState, useCallback, useEffect } from "react";
import { useRouter, useParams, Link } from "@tanstack/react-router";
import { hasPermission } from "@/lib/permissions";
import { AppShell } from "@/components/app-shell";
import { BackButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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
  Loader2,
  Lock,
  Eye,
  EyeOff,
  RefreshCw,
  Copy,
  MessageCircle,
  CheckCircle2,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { generateStrongPassword } from "@/features/users/utils/password-generator";
import { toast } from "sonner";
import { isValidTenDigitPhone, sanitizePhoneInput } from "@/lib/phone";
import { cn } from "@/lib/utils";
import type { UploadedDoc, CreateStaffInput, UpdateStaffInput } from "@/types/staff.types";
import { Card, CardContent } from "@/components/ui/card";
import { DOC_TYPES } from "@/types/staff.types";
import { mastersService } from "@/features/masters/services/masters.service";
import { staffService } from "@/features/staff/services/staff.service";
import { findStaff, saveStaff, type StaffRow } from "@/lib/staff-data";
import { apiClient } from "@/services/api/api-client";
import type { MasterOptionItem, RoleDto } from "@/types/masters.types";
import { formatDateISO, toSafeDate } from "@/lib/date-utils";
import { mediaService } from "@/features/media/media.service";
import {
  attachMediaIdsSafe,
  isMediaUuid,
  removeMediaAttachmentSafe,
  uploadSingleMediaDocument,
} from "@/features/media/components/DispatchAttachmentCard";

type StaffUploadedDoc = UploadedDoc & { mediaId?: string; url?: string };

/* ──────────────── Section Card component matching AddCustomerPage ──────────────── */
function SectionCard({
  icon: Icon,
  title,
  accentClass,
  rightAction,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  accentClass: string;
  rightAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="p-0">
        <div className={cn("flex items-center justify-between px-5 py-3.5 border-b border-border/60", accentClass)}>
          <div className="flex items-center gap-2.5">
            <Icon className="h-4 w-4 shrink-0" />
            <span className="text-xs font-black uppercase tracking-widest">{title}</span>
          </div>
          {rightAction}
        </div>
        <div className="p-5">{children}</div>
      </CardContent>
    </Card>
  );
}

export interface AddStaffPageProps {
  mode?: "create" | "edit";
  staffId?: string;
}

export function AddStaffPage({ mode = "create", staffId: propStaffId }: AddStaffPageProps = {}) {
  const router = useRouter();
  const params = useParams({ strict: false }) as { staffId?: string } | undefined;
  const effectiveStaffId = propStaffId || params?.staffId;
  const isEdit = mode === "edit" || Boolean(effectiveStaffId);

  const [loadingStaff, setLoadingStaff] = useState<boolean>(isEdit);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State - Personal Info
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  // Role & Designation from GET /api/roles
  const [staffType, setStaffType] = useState<"Field Agent" | "Office / Sales Staff">("Field Agent");
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");
  const [roleOptions, setRoleOptions] = useState<RoleDto[]>([]);
  const [loadingRoles, setLoadingRoles] = useState(true);
  const [joinDate, setJoinDate] = useState<string>("");
  const [experience, setExperience] = useState<string>("");

  // Staff Portal Credentials (Create Mode)
  const [portalPassword, setPortalPassword] = useState<string>(() => generateStrongPassword());
  const [showPortalPassword, setShowPortalPassword] = useState<boolean>(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    name: string;
    phone: string;
    email: string;
    password: string;
  } | null>(null);

  // Compensation
  const [baseSalary, setBaseSalary] = useState<string>("");

  // Shift & Roster
  const [shiftStart, setShiftStart] = useState<string>("");
  const [shiftEnd, setShiftEnd] = useState<string>("");
  const [workingHours, setWorkingHours] = useState<string>("");
  const [weekOffs, setWeekOffs] = useState<string>("");

  // Live Skills from GET /api/masters/skills/options
  const [skills, setSkills] = useState<string[]>([]);
  const [skillOptions, setSkillOptions] = useState<MasterOptionItem[]>([]);
  const [loadingSkills, setLoadingSkills] = useState(true);
  const [newSkillText, setNewSkillText] = useState("");

  // Documents
  const [docTypeInput, setDocTypeInput] = useState<string>("Aadhaar Card");
  const [docs, setDocs] = useState<StaffUploadedDoc[]>([]);
  const [uploadingDocs, setUploadingDocs] = useState(false);

  // Resolve currently active selected role
  const selectedRole = roleOptions.find((r) => r.id === selectedRoleId) || null;

  // Calculate Daily Working Hours automatically when shiftStart and shiftEnd are selected/changed
  useEffect(() => {
    if (shiftStart && shiftEnd) {
      const [sH, sM] = shiftStart.split(":").map(Number);
      const [eH, eM] = shiftEnd.split(":").map(Number);
      if (!isNaN(sH) && !isNaN(sM) && !isNaN(eH) && !isNaN(eM)) {
        let diffMinutes = eH * 60 + eM - (sH * 60 + sM);
        if (diffMinutes < 0) {
          diffMinutes += 24 * 60; // Overnight shift calculation (e.g. 22:00 to 06:00)
        }
        const rawHours = diffMinutes / 60;
        const formattedHours = Number.isInteger(rawHours)
          ? String(rawHours)
          : rawHours.toFixed(1).replace(/\.0$/, "");
        setWorkingHours(formattedHours);
      }
    } else {
      setWorkingHours("");
    }
  }, [shiftStart, shiftEnd]);

  // Fetch live Skills and Roles options concurrently from backend APIs
  useEffect(() => {
    let isMounted = true;
    async function loadMasterData() {
      try {
        setLoadingSkills(true);
        setLoadingRoles(true);

        const [skillsResult, rolesResult] = await Promise.allSettled([
          mastersService.getOptions("skills"),
          apiClient.get<RoleDto[]>("/api/roles"),
        ]);

        if (!isMounted) return;

        // 1. Process Skills options from GET /api/masters/skills/options
        if (skillsResult.status === "fulfilled") {
          const res = skillsResult.value;
          let options: MasterOptionItem[] = [];
          if (Array.isArray(res)) {
            options = res;
          } else if (res && typeof res === "object" && "data" in res && Array.isArray((res as { data?: MasterOptionItem[] }).data)) {
            options = (res as { data: MasterOptionItem[] }).data;
          }

          setSkillOptions(options);
        }

        // 2. Process Roles from GET /api/roles
        if (rolesResult.status === "fulfilled") {
          const res = rolesResult.value;
          const roles = Array.isArray(res) ? res : [];
          const activeRoles = roles.filter((r) => r.isActive !== false);
          setRoleOptions(activeRoles);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn("[AddStaffPage] Failed to fetch master options:", msg);
      } finally {
        if (isMounted) {
          setLoadingSkills(false);
          setLoadingRoles(false);
        }
      }
    }

    loadMasterData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch existing staff details when in edit mode
  useEffect(() => {
    const staffIdToLoad = effectiveStaffId;
    if (!isEdit || !staffIdToLoad) return;

    let isMounted = true;
    async function loadStaffToEdit(targetId: string) {
      try {
        setLoadingStaff(true);
        const data = await staffService.getStaffById(targetId);
        if (!isMounted) return;

        if (data) {
          setName(data.name || "");
          setPhone(data.phone || "");
          setEmail(data.email || "");
          setEmergencyPhone(data.emergencyContact || "");
          setAddress(data.residentialAddress || "");
          setNotes(data.notes || "");
          setStaffType(data.staffType === "Office / Sales Staff" ? "Office / Sales Staff" : "Field Agent");
          if (data.roleId) {
            setSelectedRoleId(data.roleId);
          } else if (data.role?.id) {
            setSelectedRoleId(data.role.id);
          }
          if (data.joiningDate) {
            const timeMs = data.joiningDate > 1e11 ? data.joiningDate : data.joiningDate * 1000;
            setJoinDate(formatDateISO(new Date(timeMs)));
          }
          if (data.experienceYears != null) {
            setExperience(String(data.experienceYears));
          }
          if (data.monthlyBaseSalary != null) {
            setBaseSalary(String(data.monthlyBaseSalary));
          }
          if (data.shiftStartTime) setShiftStart(data.shiftStartTime);
          if (data.shiftEndTime) setShiftEnd(data.shiftEndTime);
          if (data.dailyWorkingHours != null) setWorkingHours(String(data.dailyWorkingHours));
          if (data.monthlyWeekOffs != null) setWeekOffs(String(data.monthlyWeekOffs));
          setIsActive(data.isActive !== false);
        }

        if (isMediaUuid(targetId)) {
          const existingMedia = await mediaService.list("staff_document", targetId).catch(() => []);
          if (isMounted && existingMedia.length > 0) {
            setDocs(
              existingMedia.map((a) => ({
                mediaId: a.mediaId,
                url: a.url,
                type: a.category || "Identity Document",
                name: a.originalName || "Document",
                size: a.sizeBytes
                  ? a.sizeBytes > 1024 * 1024
                    ? `${(a.sizeBytes / (1024 * 1024)).toFixed(1)} MB`
                    : `${Math.round(a.sizeBytes / 1024)} KB`
                  : "Uploaded",
              })),
            );
          }
        }
      } catch (err: unknown) {
        console.warn("[AddStaffPage] Failed to fetch staff by id, falling back to local records:", err);
        if (!isMounted) return;
        const local = findStaff(targetId);
        if (local) {
          setName(local.name || "");
          setPhone(local.phone || "");
          setEmail(local.email || "");
          setEmergencyPhone(local.emergency || "");
          setAddress(local.address || "");
          setNotes(local.notes || "");
          setStaffType(local.type === "office" ? "Office / Sales Staff" : "Field Agent");
          if (local.joinedOn) setJoinDate(local.joinedOn);
          if (local.experience) setExperience(String(local.experience).replace(/[^0-9.]/g, ""));
          if (local.salary?.basic != null) setBaseSalary(String(local.salary.basic));
          if (local.shift && local.shift.includes("-")) {
            const parts = local.shift.split("-").map((s) => s.trim());
            if (parts.length === 2) {
              setShiftStart(parts[0]);
              setShiftEnd(parts[1]);
            }
          }
          if (local.skills && Array.isArray(local.skills)) {
            setSkills(local.skills);
          }
          setIsActive(local.status === "Active");
        }
      } finally {
        if (isMounted) setLoadingStaff(false);
      }
    }

    loadStaffToEdit(staffIdToLoad);

    return () => {
      isMounted = false;
    };
  }, [isEdit, effectiveStaffId]);

  // Match selected role by name if roleId was not returned directly from API
  useEffect(() => {
    const staffIdToLoad = effectiveStaffId;
    if (isEdit && roleOptions.length > 0 && !selectedRoleId && staffIdToLoad) {
      const local = findStaff(staffIdToLoad);
      const roleName = local?.designation || local?.department;
      if (roleName) {
        const found = roleOptions.find((r) => r.name.toLowerCase() === roleName.toLowerCase());
        if (found) setSelectedRoleId(found.id);
      }
    }
  }, [isEdit, roleOptions, selectedRoleId, effectiveStaffId]);

  // Sync fallback skills and documents if not populated from API
  useEffect(() => {
    const staffIdToLoad = effectiveStaffId;
    if (isEdit && staffIdToLoad && skills.length === 0) {
      const local = findStaff(staffIdToLoad);
      if (local?.skills && local.skills.length > 0) {
        setSkills(local.skills);
      } else {
        const saved = localStorage.getItem("staff_list_data");
        if (saved) {
          try {
            const list: StaffRow[] = JSON.parse(saved);
            const found = list.find((s) => s.id === staffIdToLoad);
            if (found?.skills && found.skills.length > 0) {
              setSkills(found.skills);
            }
            if (found?.documents && found.documents.length > 0 && docs.length === 0) {
              setDocs(found.documents);
            }
          } catch {
            // ignore
          }
        }
      }
    }
  }, [isEdit, effectiveStaffId, skills.length, docs.length]);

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
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || files.length === 0) return;
      setUploadingDocs(true);
      const uploadedDocs: StaffUploadedDoc[] = [];
      try {
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const sizeStr =
            file.size > 1024 * 1024
              ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
              : `${Math.round(file.size / 1024)} KB`;

          const uploaded = await uploadSingleMediaDocument("staff_document", file, {
            category: docTypeInput,
          });
          uploadedDocs.push({
            mediaId: uploaded.mediaId,
            url: uploaded.url,
            type: docTypeInput,
            name: uploaded.name,
            size: sizeStr,
          });
        }
        if (uploadedDocs.length > 0) {
          setDocs((prev) => [...prev, ...uploadedDocs]);
          toast.success(`Uploaded ${uploadedDocs.length} document(s) successfully!`);
        }
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Failed to upload document(s).");
      } finally {
        setUploadingDocs(false);
        e.target.value = "";
      }
    },
    [docTypeInput]
  );

  const handleDeleteDoc = useCallback((index: number) => {
    setDocs((prev) => {
      const target = prev[index];
      if (target?.mediaId) {
        void removeMediaAttachmentSafe(target.mediaId);
      }
      return prev.filter((_, i) => i !== index);
    });
  }, []);

  // Form Submission
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      if (!name.trim()) {
        toast.error("Staff Member Name is required");
        return;
      }

      if (!isValidTenDigitPhone(phone)) {
        toast.error("Primary phone number must be exactly 10 digits");
        return;
      }
      if (emergencyPhone.trim() && !isValidTenDigitPhone(emergencyPhone)) {
        toast.error("Emergency contact number must be exactly 10 digits");
        return;
      }

      if (!email.trim()) {
        toast.error("Email Address is required");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        toast.error("Please enter a valid Email Address");
        return;
      }

      if (!selectedRoleId) {
        toast.error("Please select a Role / Designation");
        return;
      }

      if (!joinDate.trim()) {
        toast.error("Joining Date is required");
        return;
      }

      setIsSubmitting(true);

      const jDate = toSafeDate(joinDate) || new Date();
      const joiningDateTimestamp = Math.floor(jDate.getTime() / 1000);

      // Handle Edit Mode via PUT /api/staff/{id}
      if (isEdit && effectiveStaffId) {
        const updatePayload: UpdateStaffInput = {
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || null,
          emergencyContact: emergencyPhone.trim() || null,
          residentialAddress: address.trim() || null,
          staffType: staffType,
          roleId: selectedRoleId,
          joiningDate: joiningDateTimestamp,
          experienceYears: Number(experience) || 0,
          monthlyBaseSalary: Number(baseSalary) || 0,
          shiftStartTime: shiftStart.trim() || null,
          shiftEndTime: shiftEnd.trim() || null,
          dailyWorkingHours: workingHours ? Number(workingHours) : null,
          monthlyWeekOffs: weekOffs.trim() ? Number(weekOffs) : undefined,
          notes: notes.trim() || null,
          isActive: isActive,
        };

        try {
          await staffService.updateStaff(effectiveStaffId, updatePayload);
          if (isMediaUuid(effectiveStaffId)) {
            const mediaIds = docs
              .map((d) => d.mediaId)
              .filter((id): id is string => Boolean(id));
            await attachMediaIdsSafe("staff_document", effectiveStaffId, mediaIds, "staff documents");
          }

          // Synchronize local cache
          if (typeof window !== "undefined") {
            const saved = localStorage.getItem("staff_list_data");
            if (saved) {
              try {
                const list: StaffRow[] = JSON.parse(saved);
                const updatedList = list.map((item) => {
                  if (item.id === effectiveStaffId) {
                    return {
                      ...item,
                      name: name.trim(),
                      phone: phone.trim(),
                      email: email.trim() || undefined,
                      designation: selectedRole?.name || item.designation,
                      staffType: staffType,
                      skills: skills,
                      documents: docs,
                      baseSalary: Number(baseSalary) || 0,
                      shiftStart: shiftStart.trim() || undefined,
                      shiftEnd: shiftEnd.trim() || undefined,
                      workingHours: workingHours ? Number(workingHours) : undefined,
                      weekOffs: weekOffs ? Number(weekOffs) : undefined,
                      emergencyPhone: emergencyPhone.trim() || undefined,
                      address: address.trim() || undefined,
                      notes: notes.trim() || undefined,
                      status: isActive ? ("Available" as const) : ("On Leave" as const),
                    };
                  }
                  return item;
                });
                localStorage.setItem("staff_list_data", JSON.stringify(updatedList));
              } catch {
                // ignore
              }
            }

            const existingLocal = findStaff(effectiveStaffId);
            if (existingLocal) {
              saveStaff({
                ...existingLocal,
                name: name.trim(),
                phone: phone.trim(),
                email: email.trim() || existingLocal.email,
                designation: selectedRole?.name || existingLocal.designation,
                type: staffType === "Office / Sales Staff" ? "office" : "field",
                address: address.trim() || existingLocal.address,
                emergency: emergencyPhone.trim() || existingLocal.emergency,
                skills: skills,
                shift: shiftStart && shiftEnd ? `${shiftStart} - ${shiftEnd}` : existingLocal.shift,
                joinedOn: joinDate.trim() || existingLocal.joinedOn,
                status: isActive ? "Active" : "Inactive",
              });
            }
          }

          toast.success(`Staff Member "${name.trim()}" updated successfully!`);
          router.navigate({ to: `/staff-list/${effectiveStaffId}`, replace: true });
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          console.error("[AddStaffPage] updateStaff error:", msg);
          toast.error(`Failed to update staff member: ${msg}`);
        } finally {
          setIsSubmitting(false);
        }
        return;
      }

      // Handle Create Mode via POST /api/staff
      const payload: CreateStaffInput = {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || null,
        emergencyContact: emergencyPhone.trim() || null,
        residentialAddress: address.trim() || null,
        staffType: staffType,
        roleId: selectedRoleId,
        joiningDate: joiningDateTimestamp,
        experienceYears: Number(experience) || 0,
        monthlyBaseSalary: Number(baseSalary) || 0,
        shiftStartTime: shiftStart.trim() || null,
        shiftEndTime: shiftEnd.trim() || null,
        dailyWorkingHours: workingHours ? Number(workingHours) : null,
        monthlyWeekOffs: weekOffs.trim() ? Number(weekOffs) : undefined,
        skills: skills,
        notes: notes.trim() || null,
        isActive: isActive,
        portalPassword: portalPassword.trim() || null,
      };

      try {
        const createdStaff = await staffService.createStaff(payload);
        if (createdStaff.id && isMediaUuid(createdStaff.id)) {
          const mediaIds = docs
            .map((d) => d.mediaId)
            .filter((id): id is string => Boolean(id));
          if (mediaIds.length > 0) {
            await attachMediaIdsSafe("staff_document", createdStaff.id, mediaIds, "staff documents");
          }
        }

        // Load existing staff for local cache persistence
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

        const newId = createdStaff.id || `S-${String(existingStaff.length + 1).padStart(2, "0")}`;
        const defaultDate = joinDate.trim() || formatDateISO(new Date());

        const newStaffItem: StaffRow = {
          id: newId,
          name: createdStaff.name || name.trim(),
          phone: createdStaff.phone || phone.trim(),
          email: createdStaff.email || email.trim() || undefined,
          designation: selectedRole?.name || "Staff Member",
          staffType: staffType,
          zone: undefined,
          skills: skills,
          jobs: 0,
          sla: 100,
          rating: 5.0,
          status: "Available",
          joinDate: defaultDate,
          experience: experience ? `${experience} Years` : undefined,
          baseSalary: Number(baseSalary) || 0,
          shiftStart: shiftStart.trim() || undefined,
          shiftEnd: shiftEnd.trim() || undefined,
          workingHours: workingHours ? Number(workingHours) : undefined,
          weekOffs: weekOffs ? Number(weekOffs) : undefined,
          documents: docs,
          emergencyPhone: emergencyPhone.trim() || undefined,
          address: address.trim() || undefined,
          notes: notes.trim() || undefined,
          leaves: [],
          payments: [],
        };

        const updatedList = [...existingStaff, newStaffItem];
        if (typeof window !== "undefined") {
          localStorage.setItem("staff_list_data", JSON.stringify(updatedList));
        }

        toast.success(`Staff Member "${name.trim()}" registered successfully!`);
        if (createdStaff.portalCredentials) {
          setCreatedCredentials({
            name: createdStaff.name || name.trim(),
            phone: createdStaff.phone || phone.trim(),
            email: createdStaff.portalCredentials.email,
            password: portalPassword.trim() || createdStaff.portalCredentials.password,
          });
        } else {
          router.navigate({ to: "/staff-list" });
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error("[AddStaffPage] createStaff error:", msg);
        toast.error(`Failed to create staff member: ${msg}`);
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      isEdit,
      effectiveStaffId,
      name,
      phone,
      email,
      emergencyPhone,
      address,
      notes,
      staffType,
      selectedRoleId,
      roleOptions,
      selectedRole,
      joinDate,
      experience,
      baseSalary,
      shiftStart,
      shiftEnd,
      workingHours,
      weekOffs,
      skills,
      docs,
      isActive,
      portalPassword,
      router,
    ]
  );

  if (loadingStaff && isEdit) {
    return (
      <AppShell
        title={
          <div className="flex items-center gap-3">
            <BackButton fallbackTo={effectiveStaffId ? `/staff-list/${effectiveStaffId}` : "/staff-list"} />
            <span className="font-bold tracking-tight">Edit Staff Member</span>
          </div>
        }
      >
        <div className="flex h-[45vh] flex-col items-center justify-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium text-muted-foreground">Loading staff profile...</p>
        </div>
      </AppShell>
    );
  }

  const canAccessStaffForm = isEdit
    ? hasPermission("staff:edit")
    : hasPermission("staff:create");

  if (!canAccessStaffForm) {
    return (
      <AppShell
        title={
          <div className="flex items-center gap-3">
            <BackButton fallbackTo={isEdit && effectiveStaffId ? `/staff-list/${effectiveStaffId}` : "/staff-list"} />
            <span className="font-bold tracking-tight">
              {isEdit ? "Edit Staff Member" : "Add New Staff Member"}
            </span>
          </div>
        }
      >
        <div className="mx-auto max-w-md rounded-xl border bg-card p-8 text-center shadow-sm mt-10 space-y-3">
          <div className="text-lg font-bold text-destructive">Access Restricted</div>
          <p className="text-xs text-muted-foreground">
            Your role does not have permission to {isEdit ? "edit staff members" : "create staff members"}. Contact your administrator if you need access.
          </p>
          <Link
            to="/staff-list"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Back to Staff List
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          <BackButton fallbackTo={isEdit && effectiveStaffId ? `/staff-list/${effectiveStaffId}` : "/staff-list"} />
          <span className="font-bold tracking-tight">
            {isEdit ? "Edit Staff Member" : "Add New Staff Member"}
          </span>
        </div>
      }
    >
      <div className="space-y-5 pb-28">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* 1. Basic Profile Card */}
          <SectionCard
            icon={User}
            title="1. Personal & Contact Information"
            accentClass="bg-primary/5 text-primary"
          >
            <div className="space-y-4">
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
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10-digit mobile number"
                    value={phone}
                    onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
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
                    <span>
                      Email Address <span className="text-destructive">*</span>
                    </span>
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
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10-digit emergency number"
                    value={emergencyPhone}
                    onChange={(e) => setEmergencyPhone(sanitizePhoneInput(e.target.value))}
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
          </SectionCard>

          {/* 2. Role & Designation */}
          <SectionCard
            icon={Briefcase}
            title="2. Role & Designation Assignment"
            accentClass="bg-blue-500/5 text-blue-600 dark:text-blue-400"
          >
            <div className="space-y-4">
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
                      onClick={() => setStaffType("Office / Sales Staff")}
                      className={cn(
                        "h-10 rounded-lg border text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-2",
                        staffType === "Office / Sales Staff"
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
                  <Select
                    value={selectedRoleId}
                    onValueChange={setSelectedRoleId}
                    disabled={loadingRoles && roleOptions.length === 0}
                  >
                    <SelectTrigger className="h-10 text-sm bg-background">
                      <SelectValue placeholder={loadingRoles ? "Loading roles..." : "Select Role / Designation"} />
                    </SelectTrigger>
                    <SelectContent>
                      {loadingRoles && roleOptions.length === 0 ? (
                        <div className="flex items-center justify-center p-2 text-xs text-muted-foreground">
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin text-primary" />
                          <span>Loading roles from API...</span>
                        </div>
                      ) : roleOptions.length === 0 ? (
                        <div className="p-2 text-center text-xs text-muted-foreground">
                          No roles found
                        </div>
                      ) : (
                        roleOptions.map((role) => (
                          <SelectItem key={role.id} value={role.id}>
                            {role.name || role.id}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Row 2: Joining Date & Experience */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                    <Calendar className="h-3.5 w-3.5 text-primary" />
                    <span>Joining Date</span> <span className="text-destructive font-bold">*</span>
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

              {/* Row 3: Account Active Status */}
              <div className="flex items-center justify-between p-3.5 rounded-lg border border-border/70 bg-muted/20">
                <div>
                  <Label className="text-xs font-semibold text-foreground">Staff Account Status</Label>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Toggle whether this staff member is actively available for job assignments
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      "text-xs font-bold px-2 py-0.5 rounded",
                      isActive
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {isActive ? "Active" : "Inactive"}
                  </span>
                  <Switch checked={isActive} onCheckedChange={setIsActive} />
                </div>
              </div>
            </div>
          </SectionCard>

          {/* 3. Compensation */}
          <SectionCard
            icon={Wallet}
            title="3. Compensation & Monthly Salary"
            accentClass="bg-emerald-500/5 text-emerald-600 dark:text-emerald-400"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                  <IndianRupee className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Monthly Base Salary (₹)</span> <span className="text-destructive font-bold">*</span>
                </Label>
                <Input
                  type="number"
                  placeholder="e.g. 25000"
                  value={baseSalary}
                  onChange={(e) => setBaseSalary(e.target.value)}
                  className="h-10 text-sm bg-background font-semibold"
                />
              </div>
            </div>
          </SectionCard>

          {/* 4. Shift Timings & Working Roster */}
          <SectionCard
            icon={Clock}
            title="4. Shift Timings & Working Roster"
            accentClass="bg-amber-500/5 text-amber-600 dark:text-amber-400"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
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
                <div className="flex items-center justify-between mb-1.5">
                  <Label className="text-xs font-semibold text-foreground">
                    Daily Working Hours
                  </Label>
                  {workingHours && (
                    <span className="text-[10px] text-primary font-medium bg-primary/10 px-1.5 py-0.5 rounded">
                      Auto-calculated
                    </span>
                  )}
                </div>
                <Input
                  type="number"
                  placeholder="e.g. 8 (Auto)"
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
                  placeholder="e.g. 4"
                  value={weekOffs}
                  onChange={(e) => setWeekOffs(e.target.value)}
                  className="h-10 text-sm bg-background"
                />
              </div>
            </div>
          </SectionCard>

          {/* 5. Expertise Skills Matrix */}
          <SectionCard
            icon={Wrench}
            title="5. Expertise Skills Matrix"
            accentClass="bg-indigo-500/5 text-indigo-600 dark:text-indigo-400"
            rightAction={
              <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                {skills.length} skill{skills.length === 1 ? "" : "s"} selected
              </span>
            }
          >
            <div className="space-y-4">
              {/* Master Skills Quick Select */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs font-semibold text-muted-foreground block">
                    Select Skills from Master Catalog:
                  </Label>
                  {loadingSkills && (
                    <span className="flex items-center gap-1.5 text-[11px] text-primary font-medium">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Loading master skills...
                    </span>
                  )}
                </div>

                {loadingSkills && skillOptions.length === 0 ? (
                  <div className="flex items-center gap-2 p-3 bg-muted/20 border rounded-lg text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                    <span>Loading skill options from API...</span>
                  </div>
                ) : skillOptions.length === 0 ? (
                  <div className="p-3 bg-muted/15 border rounded-lg text-xs text-muted-foreground italic">
                    No skills found in master catalog. You can type and add custom skills below.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {skillOptions.map((opt) => {
                      const skillName = String(opt.name || opt.label || opt.code || opt.id || "").trim();
                      if (!skillName) return null;
                      const isSelected = skills.some((s) => s.toLowerCase() === skillName.toLowerCase());
                      const optKey = String(opt.id || opt._id || opt.code || skillName);
                      return (
                        <button
                          key={optKey}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              handleRemoveSkill(skillName);
                            } else {
                              handleAddSkill(skillName);
                            }
                          }}
                          className={cn(
                            "rounded-full px-3 py-1 text-xs font-medium border transition-all cursor-pointer flex items-center gap-1",
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground font-semibold shadow-2xs"
                              : "border-border bg-background hover:bg-muted text-foreground"
                          )}
                        >
                          <span className="text-[11px] font-bold">{isSelected ? "✓" : "+"}</span>
                          <span>{skillName}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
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
                    No skills selected yet. Please select options above or type custom skills.
                  </span>
                )}
              </div>
            </div>
          </SectionCard>

          {/* 6. Verified KYC & ID Proof Attachments */}
          <SectionCard
            icon={FileUp}
            title="6. Verified KYC & ID Proof Attachments"
            accentClass="bg-purple-500/5 text-purple-600 dark:text-purple-400"
            rightAction={
              docs.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    docs.forEach((d) => {
                      if (d.mediaId) void removeMediaAttachmentSafe(d.mediaId);
                    });
                    setDocs([]);
                    toast.success("All attachments cleared");
                  }}
                  className="text-xs text-destructive hover:underline font-semibold cursor-pointer"
                >
                  Clear All ({docs.length})
                </button>
              ) : undefined
            }
          >
            <div className="space-y-4">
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
                        {uploadingDocs ? "Uploading documents…" : `Choose ${docTypeInput} or ID Proofs`}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        Supports PDF, PNG, JPG, WEBP (Max 10MB each)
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
          </SectionCard>

          {/* Staff Portal Credentials (Create Mode Only) */}
          {!isEdit && (
            <SectionCard
              icon={Lock}
              title="Staff Portal Login Credentials"
              accentClass="bg-emerald-50/70 text-emerald-900"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    Portal Login Email / ID
                  </Label>
                  <Input
                    readOnly
                    value={email.trim() || "Auto-generated from Staff Code on save"}
                    className="h-10 text-xs bg-muted/50 text-muted-foreground font-mono"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    Initial Staff Portal Password
                  </Label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Input
                        type={showPortalPassword ? "text" : "password"}
                        value={portalPassword}
                        onChange={(e) => setPortalPassword(e.target.value)}
                        className="h-10 pr-9 text-sm font-mono bg-background"
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPortalPassword((p) => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                        aria-label={showPortalPassword ? "Hide password" : "Show password"}
                      >
                        {showPortalPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setPortalPassword(generateStrongPassword());
                        setShowPortalPassword(true);
                      }}
                      className="h-10 gap-1.5 px-3 text-xs shrink-0"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Generate
                    </Button>
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground mt-2.5">
                Every created staff member receives dedicated mobile Staff Portal access (Attendance,
                Payroll, Targets{staffType === "Field Agent" ? ", Services, Spares & Payments" : ""})
                with zero ERP admin permissions until granted in Users &amp; Roles.
              </p>
            </SectionCard>
          )}

          {/* Action Buttons Footer */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.navigate({ to: isEdit && effectiveStaffId ? `/staff-list/${effectiveStaffId}` : "/staff-list" })}
              className="h-10 px-5 text-xs font-semibold gap-1.5 border-border/70 hover:bg-muted cursor-pointer"
            >
              <X className="h-4 w-4" />
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-10 px-6 text-xs font-bold gap-1.5 bg-primary hover:bg-primary/95 text-white shadow-md cursor-pointer"
            >
              <Save className="h-4 w-4" />
              {isSubmitting
                ? (isEdit ? "Saving Changes..." : "Saving...")
                : (isEdit ? "Save Changes" : "Save Staff Member")}
            </Button>
          </div>
        </form>
      </div>

      {/* Post-Create Staff Portal Credentials Modal */}
      <Dialog
        open={Boolean(createdCredentials)}
        onOpenChange={(open) => {
          if (!open) {
            setCreatedCredentials(null);
            router.navigate({ to: "/staff-list" });
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
              Staff Portal Credentials Created
            </DialogTitle>
          </DialogHeader>
          {createdCredentials && (
            <div className="space-y-4 text-sm">
              <p className="text-xs text-muted-foreground">
                Share these login details with <strong>{createdCredentials.name}</strong> so they
                can sign in to the mobile Staff Portal.
              </p>
              <div className="rounded-lg border bg-muted/40 p-3.5 space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Login Email / ID</span>
                  <span className="font-mono font-bold">{createdCredentials.email}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Password</span>
                  <span className="font-mono font-bold">{createdCredentials.password}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 gap-1.5"
                  onClick={() => {
                    void navigator.clipboard.writeText(
                      `Staff Portal Login\nEmail: ${createdCredentials.email}\nPassword: ${createdCredentials.password}`,
                    );
                    toast.success("Credentials copied to clipboard");
                  }}
                >
                  <Copy className="h-4 w-4" />
                  Copy
                </Button>
                <Button
                  type="button"
                  className="flex-1 gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white"
                  onClick={() => {
                    const digits = createdCredentials.phone.replace(/\D/g, "");
                    const text = encodeURIComponent(
                      `Hi ${createdCredentials.name}, your Vyavastha Staff Portal login is ready:\nEmail: ${createdCredentials.email}\nPassword: ${createdCredentials.password}`,
                    );
                    window.open(`https://wa.me/${digits}?text=${text}`, "_blank", "noopener");
                  }}
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </Button>
              </div>
              <Button
                type="button"
                className="w-full"
                onClick={() => {
                  setCreatedCredentials(null);
                  router.navigate({ to: "/staff-list" });
                }}
              >
                Done &amp; Go to Staff List
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

export function EditStaffPage(props: { staffId?: string } = {}) {
  return <AddStaffPage mode="edit" staffId={props.staffId} />;
}
