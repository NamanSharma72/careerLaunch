"use client";

import * as React from "react";
import Link from "next/link";
import {
  GraduationCap,
  User,
  BookOpen,
  Code2,
  FolderGit2,
  Briefcase,
  Award,
  Trophy,
  ExternalLink,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Eye,
  Save,
  ShieldCheck,
  Sparkles,
  FileText,
  Upload,
  Download,
  RefreshCw,
  X,
} from "lucide-react";
import { PillButton } from "@/components/ui/pill-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { StudentProfile, SkillItem, ProjectItem, CertificationItem } from "@/lib/db";
import { cn } from "@/lib/utils";

export default function StudentProfilePage() {
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [uploadingResume, setUploadingResume] = React.useState(false);
  const [syncingResume, setSyncingResume] = React.useState(false);
  const [isEditing, setIsEditing] = React.useState(false);
  const [resumePreviewUrl, setResumePreviewUrl] = React.useState<string | null>(null);
  const resumeInputRef = React.useRef<HTMLInputElement | null>(null);
  const [feedback, setFeedback] = React.useState<{ text: string; type: "success" | "error" } | null>(null);

  const [user, setUser] = React.useState<{ id: string; name: string; email: string; avatarUrl?: string } | null>(null);
  const [profile, setProfile] = React.useState<StudentProfile | null>(null);

  // New skill input state
  const [newSkillName, setNewSkillName] = React.useState("");
  const [newSkillCategory, setNewSkillCategory] = React.useState<"technical" | "non-technical">("technical");

  // New project input state
  const [newProjectTitle, setNewProjectTitle] = React.useState("");
  const [newProjectDesc, setNewProjectDesc] = React.useState("");
  const [newProjectTech, setNewProjectTech] = React.useState("");
  const [newProjectGithub, setNewProjectGithub] = React.useState("");
  const [newProjectDemo, setNewProjectDemo] = React.useState("");

  // New certification input state
  const [newCertName, setNewCertName] = React.useState("");
  const [newCertIssuer, setNewCertIssuer] = React.useState("");
  const [newCertLink, setNewCertLink] = React.useState("");

  React.useEffect(() => {
    let mounted = true;
    const fetchProfile = async () => {
      try {
        const res = await fetch("/api/profile/student", { cache: "no-store" });
        const data = await res.json();
        if (mounted && res.ok && data.success) {
          setUser(data.user);
          setProfile(data.profile);
        }
      } catch {
        if (mounted) setFeedback({ text: "Failed to load student profile.", type: "error" });
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchProfile();
    return () => {
      mounted = false;
    };
  }, []);

  // Compute profile completion percentage and missing items
  const completionDetails = React.useMemo(() => {
    if (!profile) return { percent: 0, missing: [] };

    const items = [
      { name: "Full Name", done: !!user?.name },
      { name: "Contact Phone", done: !!profile.phone },
      { name: "Bio & Headline", done: !!profile.bio },
      { name: "Degree & Institution", done: !!profile.degree && !!profile.institution },
      { name: "Department & CGPA", done: !!profile.department && profile.cgpa !== undefined },
      { name: "Technical Skills", done: profile.skills.some((s) => s.category === "technical") },
      { name: "Non-Technical Skills", done: profile.skills.some((s) => s.category === "non-technical") },
      { name: "Projects Portfolio", done: profile.projects.length > 0 },
      { name: "Certifications", done: profile.certifications.length > 0 },
    ];

    const completedCount = items.filter((i) => i.done).length;
    const percent = Math.round((completedCount / items.length) * 100);
    const missing = items.filter((i) => !i.done).map((i) => i.name);

    return { percent, missing };
  }, [profile, user]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfile((prev) => (prev ? { ...prev, avatarUrl: reader.result as string } : null));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async () => {
    if (!profile) return;
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/profile/student", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: user?.name,
          phone: profile.phone,
          bio: profile.bio,
          location: profile.location,
          institution: profile.institution,
          department: profile.department,
          degree: profile.degree,
          graduationYear: profile.graduationYear,
          cgpa: profile.cgpa,
          avatarUrl: profile.avatarUrl,
          portfolioUrl: profile.portfolioUrl,
          githubUrl: profile.githubUrl,
          linkedinUrl: profile.linkedinUrl,
          skills: profile.skills,
          projects: profile.projects,
          experience: profile.experience,
          certifications: profile.certifications,
          achievements: profile.achievements,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setProfile(data.profile);
        setIsEditing(false);
        setFeedback({ text: "Profile updated successfully!", type: "success" });
      } else {
        setFeedback({ text: data.error || "Failed to update profile.", type: "error" });
      }
    } catch {
      setFeedback({ text: "Network error occurred.", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = () => {
    if (!newSkillName.trim() || !profile) return;
    const newSkill: SkillItem = {
      id: `sk_${Date.now()}`,
      name: newSkillName.trim(),
      category: newSkillCategory,
      level: "intermediate",
      status: "self_declared",
    };
    setProfile({
      ...profile,
      skills: [...profile.skills, newSkill],
    });
    setNewSkillName("");
  };

  const handleDeleteSkill = (skillId: string) => {
    if (!profile) return;
    setProfile({
      ...profile,
      skills: profile.skills.filter((s) => s.id !== skillId),
    });
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !profile) return;

    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ text: "Resume file must be 5 MB or smaller.", type: "error" });
      return;
    }

    setUploadingResume(true);
    setFeedback(null);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsDataURL(file);
      });

      const resumePayload = {
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || "application/pdf",
        uploadedAt: new Date().toISOString(),
        dataUrl,
      };

      const res = await fetch("/api/profile/student", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume: resumePayload }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setProfile(data.profile);
        setFeedback({ text: `Saved "${file.name}" to your profile.`, type: "success" });
      } else {
        setFeedback({ text: data?.error || "Failed to save resume.", type: "error" });
      }
    } catch {
      setFeedback({ text: "Could not upload resume. Please try again.", type: "error" });
    } finally {
      setUploadingResume(false);
    }
  };

  const handleViewResume = async () => {
    if (!profile?.resume?.dataUrl) {
      setFeedback({ text: "Resume preview unavailable. Please re-upload your resume.", type: "error" });
      return;
    }
    try {
      const res = await fetch(profile.resume.dataUrl);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      setResumePreviewUrl(blobUrl);
    } catch {
      setFeedback({ text: "Could not open resume preview.", type: "error" });
    }
  };

  const closeResumePreview = () => {
    if (resumePreviewUrl) {
      URL.revokeObjectURL(resumePreviewUrl);
    }
    setResumePreviewUrl(null);
  };

  const handleRemoveResume = async () => {
    if (!profile) return;
    setUploadingResume(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/profile/student", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume: null }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setProfile(data.profile);
        setFeedback({ text: "Resume removed from your profile.", type: "success" });
      }
    } catch {
      setFeedback({ text: "Failed to remove resume.", type: "error" });
    } finally {
      setUploadingResume(false);
    }
  };

  const handleRefillFromResume = async () => {
    if (!profile?.resume?.dataUrl) return;
    setSyncingResume(true);
    setFeedback(null);

    try {
      const blobRes = await fetch(profile.resume.dataUrl);
      const blob = await blobRes.blob();
      const file = new File([blob], profile.resume.fileName, {
        type: profile.resume.mimeType || "application/pdf",
      });

      const formData = new FormData();
      formData.append("file", file);

      const parseRes = await fetch("/api/onboarding/parse-resume", {
        method: "POST",
        body: formData,
      });
      const parseData = await parseRes.json();

      if (!parseRes.ok || !parseData.success || !parseData.parsed) {
        setFeedback({
          text: parseData?.error || "Could not parse details from this resume.",
          type: "error",
        });
        return;
      }

      const p = parseData.parsed;
      const existingSkillKeys = new Set(profile.skills.map((s) => s.name.trim().toLowerCase()));
      const mergedSkills = [...profile.skills];
      for (const sName of p.skills || []) {
        const clean = String(sName || "").trim();
        if (clean && !existingSkillKeys.has(clean.toLowerCase())) {
          existingSkillKeys.add(clean.toLowerCase());
          mergedSkills.push({
            id: `sk_res_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            name: clean,
            category: "technical",
            level: "intermediate",
            status: "self_declared",
          });
        }
      }

      const existingProjTitles = new Set(profile.projects.map((pr) => pr.title.trim().toLowerCase()));
      const mergedProjects = [...profile.projects];
      for (const pr of p.projects || []) {
        const title = String(pr?.title || "").trim();
        if (title && !existingProjTitles.has(title.toLowerCase())) {
          existingProjTitles.add(title.toLowerCase());
          mergedProjects.push({
            id: `prj_res_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            title,
            description: pr.description || "",
            technologies: Array.isArray(pr.technologies) ? pr.technologies : [],
          });
        }
      }

      const updatedPayload = {
        phone: profile.phone || p.phone || undefined,
        location: profile.location || p.location || undefined,
        bio: profile.bio || p.bio || undefined,
        institution: profile.institution || p.college || undefined,
        degree: profile.degree || p.degree || undefined,
        department: profile.department || p.branch || undefined,
        graduationYear: profile.graduationYear || p.graduationYear || undefined,
        cgpa: profile.cgpa ?? p.cgpa ?? undefined,
        githubUrl: profile.githubUrl || p.githubUrl || undefined,
        linkedinUrl: profile.linkedinUrl || p.linkedinUrl || undefined,
        portfolioUrl: profile.portfolioUrl || p.portfolioUrl || undefined,
        skills: mergedSkills,
        projects: mergedProjects,
      };

      const saveRes = await fetch("/api/profile/student", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedPayload),
      });
      const saveData = await saveRes.json();
      if (saveRes.ok && saveData.success) {
        setProfile(saveData.profile);
        setFeedback({
          text: "Profile updated with details extracted from your resume!",
          type: "success",
        });
      } else {
        setFeedback({ text: saveData?.error || "Failed to save synced profile.", type: "error" });
      }
    } catch {
      setFeedback({ text: "Error while parsing resume.", type: "error" });
    } finally {
      setSyncingResume(false);
    }
  };

  const handleAddProject = () => {
    if (!newProjectTitle.trim() || !profile) return;
    const newProj: ProjectItem = {
      id: `prj_${Date.now()}`,
      title: newProjectTitle.trim(),
      description: newProjectDesc.trim(),
      technologies: newProjectTech.split(",").map((t) => t.trim()).filter(Boolean),
      githubUrl: newProjectGithub.trim() || undefined,
      deploymentUrl: newProjectDemo.trim() || undefined,
    };
    setProfile({
      ...profile,
      projects: [...profile.projects, newProj],
    });
    setNewProjectTitle("");
    setNewProjectDesc("");
    setNewProjectTech("");
    setNewProjectGithub("");
    setNewProjectDemo("");
  };

  const handleDeleteProject = (projId: string) => {
    if (!profile) return;
    setProfile({
      ...profile,
      projects: profile.projects.filter((p) => p.id !== projId),
    });
  };

  const handleAddCert = () => {
    if (!newCertName.trim() || !profile) return;
    const newCert: CertificationItem = {
      id: `cert_${Date.now()}`,
      name: newCertName.trim(),
      issuer: newCertIssuer.trim(),
      issueDate: new Date().getFullYear().toString(),
      verificationUrl: newCertLink.trim() || undefined,
    };
    setProfile({
      ...profile,
      certifications: [...profile.certifications, newCert],
    });
    setNewCertName("");
    setNewCertIssuer("");
    setNewCertLink("");
  };

  const handleDeleteCert = (certId: string) => {
    if (!profile) return;
    setProfile({
      ...profile,
      certifications: profile.certifications.filter((c) => c.id !== certId),
    });
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[60vh]">
        <div className="size-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const technicalSkills = profile?.skills.filter((s) => s.category === "technical") ?? [];
  const nonTechnicalSkills = profile?.skills.filter((s) => s.category === "non-technical") ?? [];

  return (
    <div className="space-y-8 p-6 sm:p-8 max-w-6xl mx-auto">
      {/* Profile Header Card */}
      <div className="p-6 sm:p-8 rounded-[24px] border border-border bg-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="relative size-20 rounded-2xl bg-danger/20 text-danger/5 font-bold text-2xl flex items-center justify-center overflow-hidden border-2 border-accent/30 shadow-md">
            {profile?.avatarUrl ? (
              <img src={profile.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <span>{user?.name?.charAt(0) || "S"}</span>
            )}
            {isEditing && (
              <label
                htmlFor="avatar-upload"
                className="absolute inset-0 bg-black/60 flex items-center justify-center text-[10px] text-foreground font-medium cursor-pointer"
              >
                Change
              </label>
            )}
          </div>
          <input
            id="avatar-upload"
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            className="hidden"
          />

          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                {user?.name || "Student"}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-accent/15/20 text-danger/80 border border-accent/40">
                Verified Student
              </span>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {profile?.degree || "Undergraduate Student"} • {profile?.institution || "Institution"}
            </p>
            <p className="text-xs text-muted-foreground">{user?.email}</p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          <Link href={`/p/student/${user?.id}`} target="_blank">
            <PillButton
              variant="secondary"
              size="sm"
              icon={<ExternalLink className="size-3.5" />}
              className="border-border text-foreground/90 hover:bg-muted"
            >
              Public View
            </PillButton>
          </Link>

          {isEditing ? (
            <PillButton
              variant="primary"
              size="sm"
              disabled={saving}
              onClick={handleSaveProfile}
              icon={<Save className="size-3.5" />}
            >
              {saving ? "Saving..." : "Save Profile"}
            </PillButton>
          ) : (
            <PillButton
              variant="primary"
              size="sm"
              onClick={() => setIsEditing(true)}
              icon={<Edit3 className="size-3.5" />}
            >
              Edit Profile
            </PillButton>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={cn(
            "p-3 rounded-xl border text-xs flex items-center gap-2",
            feedback.type === "success"
              ? "border-success bg-success/5 text-success"
              : "border-danger bg-danger/5 text-danger/80"
          )}
        >
          {feedback.type === "success" ? <CheckCircle2 className="size-4 text-success" /> : <AlertCircle className="size-4 text-danger/80" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Completion Ring & Missing Checklist Section */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center p-6 rounded-[24px] border border-border bg-white shadow-sm">
        {/* Profile Completion Ring */}
        <div className="md:col-span-4 flex items-center gap-4">
          <div className="relative size-24 shrink-0 flex items-center justify-center">
            <svg className="size-24 -rotate-90">
              <circle
                cx="48"
                cy="48"
                r="40"
                stroke="currentColor"
                strokeWidth="7"
                fill="transparent"
                className="text-muted-foreground"
              />
              <circle
                cx="48"
                cy="48"
                r="40"
                stroke="currentColor"
                strokeWidth="7"
                strokeDasharray={251.2}
                strokeDashoffset={251.2 - (251.2 * completionDetails.percent) / 100}
                strokeLinecap="round"
                fill="transparent"
                className="text-primary transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-heading font-extrabold text-xl text-foreground">
                {completionDetails.percent}%
              </span>
              <span className="text-[9px] uppercase font-semibold text-muted-foreground -mt-1">
                Completed
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <h3 className="font-heading font-bold text-sm text-foreground">Profile Strength</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Complete profiles unlock accurate deterministic fit scores and targeted opportunity alerts.
            </p>
          </div>
        </div>

        {/* Missing Information Checklist */}
        <div className="md:col-span-8 border-t md:border-t-0 md:border-l border-border/50 md:pl-6 pt-4 md:pt-0 space-y-2">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
            Missing Information Checklist
          </span>
          {completionDetails.missing.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {completionDetails.missing.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200"
                >
                  <AlertCircle className="size-3 text-amber-600" />
                  <span>Add {item}</span>
                </span>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs font-semibold text-success">
              <CheckCircle2 className="size-4 text-success" />
              <span>All essential telemetry sections completed! Your profile is verified ready.</span>
            </div>
          )}
        </div>
      </div>

      {/* My Resume Card */}
      {resumePreviewUrl && profile?.resume && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={closeResumePreview}
        >
          <div
            className="w-full max-w-4xl h-[85vh] bg-card border border-border rounded-3xl shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:px-6 border-b border-border flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="font-heading font-bold text-sm sm:text-base text-foreground truncate">
                  {profile.resume.fileName}
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  {Math.max(1, Math.round(profile.resume.fileSize / 1024))} KB
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={resumePreviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground"
                >
                  <ExternalLink className="size-3.5" />
                  Open in Tab
                </a>
                <a
                  href={profile.resume.dataUrl}
                  download={profile.resume.fileName}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold"
                >
                  <Download className="size-3.5" />
                  Download
                </a>
                <button
                  type="button"
                  onClick={closeResumePreview}
                  aria-label="Close resume preview"
                  className="size-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-100 overflow-hidden">
              {/pdf|text|plain/i.test(profile.resume.mimeType) || /\.(pdf|txt|md)$/i.test(profile.resume.fileName) ? (
                <iframe
                  src={resumePreviewUrl}
                  title={profile.resume.fileName}
                  className="w-full h-full border-0"
                />
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-3">
                  <FileText className="size-12 text-muted-foreground/60" />
                  <p className="text-sm font-semibold text-foreground">
                    In-browser preview is available for PDF and TXT files.
                  </p>
                  <p className="text-xs text-muted-foreground max-w-md">
                    Click <strong>Download</strong> above to open <strong>{profile.resume.fileName}</strong> in Word or your document viewer.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="p-6 rounded-[22px] border border-border bg-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <input
          ref={resumeInputRef}
          type="file"
          accept=".pdf,.docx,.txt,.md"
          onChange={handleResumeUpload}
          className="hidden"
        />

        <div className="flex items-start gap-4">
          <div className="size-12 rounded-2xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
            <FileText className="size-6" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="font-heading font-bold text-base text-foreground">My Resume</h3>
              {profile?.resume && (
                <Badge className="bg-teal-50 text-teal-800 border border-teal-200 text-[10px]">
                  Uploaded
                </Badge>
              )}
            </div>
            {profile?.resume ? (
              <p className="text-xs text-muted-foreground">
                <strong className="text-foreground">{profile.resume.fileName}</strong>{" "}
                ({Math.max(1, Math.round(profile.resume.fileSize / 1024))} KB •{" "}
                Uploaded {new Date(profile.resume.uploadedAt).toLocaleDateString()})
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Upload your resume (PDF, DOCX, or TXT up to 5 MB) to keep it handy or re-fill missing profile fields.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {profile?.resume ? (
            <>
              <button
                type="button"
                onClick={handleViewResume}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors cursor-pointer"
              >
                <Eye className="size-3.5" />
                View
              </button>
              <a
                href={profile.resume.dataUrl}
                download={profile.resume.fileName}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors"
              >
                <Download className="size-3.5" />
                Download
              </a>
              <PillButton
                variant="secondary"
                size="sm"
                disabled={syncingResume || uploadingResume}
                onClick={handleRefillFromResume}
                icon={<RefreshCw className={cn("size-3.5", syncingResume && "animate-spin")} />}
              >
                {syncingResume ? "Syncing..." : "Sync Missing Fields"}
              </PillButton>
              <a
                href="/student/skill-gap"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-teal-200 bg-teal-50 hover:bg-teal-100 text-xs font-semibold text-teal-900 transition-colors"
              >
                Check ATS Fit →
              </a>
              <PillButton
                variant="primary"
                size="sm"
                disabled={uploadingResume || syncingResume}
                onClick={() => resumeInputRef.current?.click()}
                icon={<Upload className="size-3.5" />}
              >
                {uploadingResume ? "Uploading..." : "Replace"}
              </PillButton>
              <button
                type="button"
                disabled={uploadingResume}
                onClick={handleRemoveResume}
                title="Remove resume"
                className="p-2 rounded-full border border-border text-muted-foreground hover:text-danger hover:border-danger/40 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="size-4" />
              </button>
            </>
          ) : (
            <PillButton
              variant="primary"
              size="sm"
              disabled={uploadingResume}
              onClick={() => resumeInputRef.current?.click()}
              icon={<Upload className="size-3.5" />}
            >
              {uploadingResume ? "Uploading..." : "Upload Resume"}
            </PillButton>
          )}
        </div>
      </div>

      {/* Tabs Container */}
      <Tabs defaultValue="personal" className="space-y-6">
        <TabsList className="bg-muted/80 p-1.5 rounded-2xl flex flex-wrap border border-border">
          <TabsTrigger value="personal" className="rounded-xl text-xs sm:text-sm font-medium">
            Personal
          </TabsTrigger>
          <TabsTrigger value="academic" className="rounded-xl text-xs sm:text-sm font-medium">
            Academic
          </TabsTrigger>
          <TabsTrigger value="skills" className="rounded-xl text-xs sm:text-sm font-medium">
            Skills ({profile?.skills.length || 0})
          </TabsTrigger>
          <TabsTrigger value="projects" className="rounded-xl text-xs sm:text-sm font-medium">
            Projects ({profile?.projects.length || 0})
          </TabsTrigger>
          <TabsTrigger value="experience" className="rounded-xl text-xs sm:text-sm font-medium">
            Experience
          </TabsTrigger>
          <TabsTrigger value="certifications" className="rounded-xl text-xs sm:text-sm font-medium">
            Certifications
          </TabsTrigger>
          <TabsTrigger value="achievements" className="rounded-xl text-xs sm:text-sm font-medium">
            Achievements
          </TabsTrigger>
        </TabsList>

        {/* 1. PERSONAL TAB */}
        <TabsContent value="personal" className="p-6 sm:p-8 rounded-[24px] border border-border bg-white shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b pb-3">
            <h3 className="font-heading font-bold text-lg text-foreground">Personal & Contact Telemetry</h3>
            {isEditing && <span className="text-xs text-amber-700 font-medium">Editing Active</span>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-foreground/90 font-semibold">Phone Number</Label>
              <Input
                disabled={!isEditing}
                value={profile?.phone || ""}
                onChange={(e) => setProfile((p) => (p ? { ...p, phone: e.target.value } : null))}
                placeholder="+1 (555) 000-0000"
                className="disabled:opacity-80 disabled:bg-background"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-foreground/90 font-semibold">Current Location</Label>
              <Input
                disabled={!isEditing}
                value={profile?.location || ""}
                onChange={(e) => setProfile((p) => (p ? { ...p, location: e.target.value } : null))}
                placeholder="City, Country"
                className="disabled:opacity-80 disabled:bg-background"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-foreground/90 font-semibold">Bio / Professional Summary</Label>
            <Textarea
              disabled={!isEditing}
              rows={4}
              value={profile?.bio || ""}
              onChange={(e) => setProfile((p) => (p ? { ...p, bio: e.target.value } : null))}
              placeholder="Summary of engineering focus and aspirations..."
              className="disabled:opacity-80 disabled:bg-background"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-foreground/90 font-semibold">Portfolio URL</Label>
              <Input
                disabled={!isEditing}
                value={profile?.portfolioUrl || ""}
                onChange={(e) => setProfile((p) => (p ? { ...p, portfolioUrl: e.target.value } : null))}
                placeholder="https://yourportfolio.dev"
                className="disabled:opacity-80 disabled:bg-background text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-foreground/90 font-semibold">GitHub Profile</Label>
              <Input
                disabled={!isEditing}
                value={profile?.githubUrl || ""}
                onChange={(e) => setProfile((p) => (p ? { ...p, githubUrl: e.target.value } : null))}
                placeholder="https://github.com/username"
                className="disabled:opacity-80 disabled:bg-background text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-foreground/90 font-semibold">LinkedIn Profile</Label>
              <Input
                disabled={!isEditing}
                value={profile?.linkedinUrl || ""}
                onChange={(e) => setProfile((p) => (p ? { ...p, linkedinUrl: e.target.value } : null))}
                placeholder="https://linkedin.com/in/username"
                className="disabled:opacity-80 disabled:bg-background text-xs"
              />
            </div>
          </div>
        </TabsContent>

        {/* 2. ACADEMIC TAB */}
        <TabsContent value="academic" className="p-6 sm:p-8 rounded-[24px] border border-border bg-white shadow-sm space-y-5">
          <div className="border-b pb-3">
            <h3 className="font-heading font-bold text-lg text-foreground">Academic Enrollment & Performance</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-foreground/90 font-semibold">Institution</Label>
              <Input
                disabled={!isEditing}
                value={profile?.institution || ""}
                onChange={(e) => setProfile((p) => (p ? { ...p, institution: e.target.value } : null))}
                className="disabled:opacity-80 disabled:bg-background"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-foreground/90 font-semibold">Department</Label>
              <Input
                disabled={!isEditing}
                value={profile?.department || ""}
                onChange={(e) => setProfile((p) => (p ? { ...p, department: e.target.value } : null))}
                className="disabled:opacity-80 disabled:bg-background"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-foreground/90 font-semibold">Degree Program</Label>
              <Input
                disabled={!isEditing}
                value={profile?.degree || ""}
                onChange={(e) => setProfile((p) => (p ? { ...p, degree: e.target.value } : null))}
                className="disabled:opacity-80 disabled:bg-background"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-foreground/90 font-semibold">Expected Graduation Year</Label>
              <Input
                disabled={!isEditing}
                type="number"
                value={profile?.graduationYear || ""}
                onChange={(e) => setProfile((p) => (p ? { ...p, graduationYear: Number(e.target.value) } : null))}
                className="disabled:opacity-80 disabled:bg-background"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-foreground/90 font-semibold">Current CGPA / Percentage</Label>
              <Input
                disabled={!isEditing}
                type="number"
                step="0.01"
                value={profile?.cgpa || ""}
                onChange={(e) => setProfile((p) => (p ? { ...p, cgpa: Number(e.target.value) } : null))}
                className="disabled:opacity-80 disabled:bg-background"
              />
            </div>
          </div>
        </TabsContent>

        {/* 3. SKILLS TAB */}
        <TabsContent value="skills" className="p-6 sm:p-8 rounded-[24px] border border-border bg-white shadow-sm space-y-8">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <h3 className="font-heading font-bold text-lg text-foreground">Verified & Self-Declared Skills</h3>
              <p className="text-xs text-muted-foreground">
                Skills tagged as Verified have been attested through benchmark evaluations or institutional coursework.
              </p>
            </div>
          </div>

          {/* Technical Skills */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Code2 className="size-4 text-primary" />
              <span>Technical Skills ({technicalSkills.length})</span>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {technicalSkills.map((sk) => (
                <div
                  key={sk.id}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-border bg-background text-xs font-medium text-foreground shadow-xs"
                >
                  <span>{sk.name}</span>
                  <span
                    className={cn(
                      "text-[10px] px-2 py-0.5 rounded-full font-semibold",
                      sk.status === "verified"
                        ? "bg-success/20 text-success border border-success"
                        : "bg-amber-100 text-amber-800 border border-amber-300"
                    )}
                  >
                    {sk.status === "verified" ? "✓ Verified" : "Self-declared"}
                  </span>
                  {isEditing && (
                    <button
                      type="button"
                      onClick={() => handleDeleteSkill(sk.id)}
                      className="text-muted-foreground hover:text-danger/80 ml-1 cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Non-Technical Skills */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Sparkles className="size-4 text-primary" />
              <span>Non-Technical & Professional Skills ({nonTechnicalSkills.length})</span>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {nonTechnicalSkills.map((sk) => (
                <div
                  key={sk.id}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-border bg-background text-xs font-medium text-foreground shadow-xs"
                >
                  <span>{sk.name}</span>
                  <span
                    className={cn(
                      "text-[10px] px-2 py-0.5 rounded-full font-semibold",
                      sk.status === "verified"
                        ? "bg-success/20 text-success border border-success"
                        : "bg-amber-100 text-amber-800 border border-amber-300"
                    )}
                  >
                    {sk.status === "verified" ? "✓ Verified" : "Self-declared"}
                  </span>
                  {isEditing && (
                    <button
                      type="button"
                      onClick={() => handleDeleteSkill(sk.id)}
                      className="text-muted-foreground hover:text-danger/80 ml-1 cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Add Skill Form (when editing) */}
          {isEditing && (
            <div className="p-4 rounded-2xl border border-dashed border-accent/40 bg-accent/15/5 space-y-3">
              <span className="text-xs font-semibold text-danger/80 uppercase tracking-wider block">
                Add New Skill
              </span>
              <div className="flex flex-col sm:flex-row gap-3">
                <Input
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  placeholder="e.g. Next.js, System Design, Communication"
                  className="bg-white"
                />
                <select
                  value={newSkillCategory}
                  onChange={(e) => setNewSkillCategory(e.target.value as any)}
                  className="px-3 py-2 rounded-xl border border-border bg-white text-xs font-medium"
                >
                  <option value="technical">Technical</option>
                  <option value="non-technical">Non-Technical</option>
                </select>
                <PillButton
                  variant="primary"
                  size="sm"
                  onClick={handleAddSkill}
                  icon={<Plus className="size-3.5" />}
                  className="shrink-0"
                >
                  Add Skill
                </PillButton>
              </div>
            </div>
          )}
        </TabsContent>

        {/* 4. PROJECTS TAB */}
        <TabsContent value="projects" className="p-6 sm:p-8 rounded-[24px] border border-border bg-white shadow-sm space-y-6">
          <div className="border-b pb-3">
            <h3 className="font-heading font-bold text-lg text-foreground">Engineering & Capstone Projects</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {profile?.projects.map((proj) => (
              <div
                key={proj.id}
                className="p-5 rounded-2xl border border-border bg-background/60 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between">
                    <h4 className="font-heading font-bold text-base text-foreground">{proj.title}</h4>
                    {isEditing && (
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(proj.id)}
                        className="text-muted-foreground hover:text-danger/80 cursor-pointer"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{proj.description}</p>
                </div>

                <div className="space-y-3 pt-2">
                  <div className="flex flex-wrap gap-1.5">
                    {proj.technologies.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-md bg-white border border-border text-[10px] font-medium text-foreground/90"
                      >
                        {t}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-3 pt-1 border-t border-border text-xs">
                    {proj.githubUrl && (
                      <a
                        href={proj.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground font-medium"
                      >
                        <svg className="size-3.5 fill-current" viewBox="0 0 24 24">
                          <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                        </svg>
                        <span>Source</span>
                      </a>
                    )}
                    {proj.deploymentUrl && (
                      <a
                        href={proj.deploymentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline font-semibold"
                      >
                        <ExternalLink className="size-3.5" />
                        <span>Live Demo</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {isEditing && (
            <div className="p-5 rounded-2xl border border-dashed border-accent/40 bg-accent/15/5 space-y-4">
              <span className="text-xs font-semibold text-danger/80 uppercase tracking-wider block">
                Add New Project
              </span>
              <div className="space-y-3">
                <Input
                  value={newProjectTitle}
                  onChange={(e) => setNewProjectTitle(e.target.value)}
                  placeholder="Project Title"
                  className="bg-white"
                />
                <Textarea
                  rows={2}
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  placeholder="Detailed description of what you engineered..."
                  className="bg-white"
                />
                <Input
                  value={newProjectTech}
                  onChange={(e) => setNewProjectTech(e.target.value)}
                  placeholder="Technologies (comma separated, e.g. React, Node.js, Redis)"
                  className="bg-white"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    value={newProjectGithub}
                    onChange={(e) => setNewProjectGithub(e.target.value)}
                    placeholder="GitHub Repo URL"
                    className="bg-white"
                  />
                  <Input
                    value={newProjectDemo}
                    onChange={(e) => setNewProjectDemo(e.target.value)}
                    placeholder="Live Deployment URL"
                    className="bg-white"
                  />
                </div>
                <PillButton
                  variant="primary"
                  size="sm"
                  onClick={handleAddProject}
                  icon={<Plus className="size-3.5" />}
                >
                  Save Project
                </PillButton>
              </div>
            </div>
          )}
        </TabsContent>

        {/* 5. EXPERIENCE TAB */}
        <TabsContent value="experience" className="p-6 sm:p-8 rounded-[24px] border border-border bg-white shadow-sm space-y-4">
          <div className="border-b pb-3">
            <h3 className="font-heading font-bold text-lg text-foreground">Internships & Professional Experience</h3>
          </div>

          {profile?.experience.length ? (
            <div className="space-y-4">
              {profile.experience.map((exp) => (
                <div key={exp.id} className="p-4 rounded-xl border border-border bg-background">
                  <div className="flex items-center justify-between">
                    <h4 className="font-heading font-bold text-sm text-foreground">{exp.role}</h4>
                    <span className="text-xs text-muted-foreground">{exp.startDate} - {exp.endDate || "Present"}</span>
                  </div>
                  <p className="text-xs text-primary font-semibold">{exp.company} • {exp.location}</p>
                  <p className="text-xs text-muted-foreground mt-2">{exp.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-xs text-muted-foreground">
              No internships logged yet. Click &quot;Edit Profile&quot; to add your industry experience.
            </div>
          )}
        </TabsContent>

        {/* 6. CERTIFICATIONS TAB */}
        <TabsContent value="certifications" className="p-6 sm:p-8 rounded-[24px] border border-border bg-white shadow-sm space-y-6">
          <div className="border-b pb-3">
            <h3 className="font-heading font-bold text-lg text-foreground">Certifications & Course Credentials</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {profile?.certifications.map((cert) => (
              <div key={cert.id} className="p-4 rounded-xl border border-border bg-background space-y-2">
                <div className="flex items-start justify-between">
                  <h4 className="font-heading font-bold text-sm text-foreground">{cert.name}</h4>
                  {isEditing && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCert(cert.id)}
                      className="text-muted-foreground hover:text-danger/80 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">Issuer: {cert.issuer} • {cert.issueDate}</p>
                {cert.verificationUrl && (
                  <a
                    href={cert.verificationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-semibold"
                  >
                    <ShieldCheck className="size-3.5" />
                    <span>View Attestation</span>
                  </a>
                )}
              </div>
            ))}
          </div>

          {isEditing && (
            <div className="p-4 rounded-2xl border border-dashed border-accent/40 bg-accent/15/5 space-y-3">
              <span className="text-xs font-semibold text-danger/80 uppercase tracking-wider block">
                Add Certification
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  value={newCertName}
                  onChange={(e) => setNewCertName(e.target.value)}
                  placeholder="Certification Name"
                  className="bg-white"
                />
                <Input
                  value={newCertIssuer}
                  onChange={(e) => setNewCertIssuer(e.target.value)}
                  placeholder="Issuing Organization"
                  className="bg-white"
                />
                <Input
                  value={newCertLink}
                  onChange={(e) => setNewCertLink(e.target.value)}
                  placeholder="Verification Link"
                  className="bg-white"
                />
              </div>
              <PillButton
                variant="primary"
                size="sm"
                onClick={handleAddCert}
                icon={<Plus className="size-3.5" />}
              >
                Add Certification
              </PillButton>
            </div>
          )}
        </TabsContent>

        {/* 7. ACHIEVEMENTS TAB */}
        <TabsContent value="achievements" className="p-6 sm:p-8 rounded-[24px] border border-border bg-white shadow-sm space-y-4">
          <div className="border-b pb-3">
            <h3 className="font-heading font-bold text-lg text-foreground">Honors, Awards & Competitions</h3>
          </div>

          {profile?.achievements.map((ach) => (
            <div key={ach.id} className="p-4 rounded-xl border border-border bg-background space-y-1">
              <div className="flex items-center justify-between">
                <h4 className="font-heading font-bold text-sm text-foreground">{ach.title}</h4>
                <span className="text-xs text-muted-foreground">{ach.date}</span>
              </div>
              <p className="text-xs text-muted-foreground">{ach.description}</p>
            </div>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
