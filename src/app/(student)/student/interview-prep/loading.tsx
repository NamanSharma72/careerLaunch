export default function InterviewPrepLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
        <div className="size-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <span>Loading Interview Prep workspace...</span>
      </div>
      <div className="h-10 w-72 bg-slate-200/80 rounded-xl" />
      <div className="h-32 bg-slate-100 border border-border rounded-3xl" />
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-44 bg-slate-100 border border-border rounded-3xl" />
        ))}
      </div>
    </div>
  );
}
