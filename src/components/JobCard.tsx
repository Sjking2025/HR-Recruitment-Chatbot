import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Briefcase, MapPin, DollarSign, Clock, ChevronRight } from "lucide-react";
import { useState } from "react";

interface JobCardProps {
  job: any;
  onApply: (job: any) => void;
}

export const JobCard = ({ job, onApply }: JobCardProps) => {
  const [showDetails, setShowDetails] = useState(false);

  const formatSalary = (min?: number, max?: number) => {
    if (!min && !max) return "Competitive";
    if (!max) return `$${min.toLocaleString()}+`;
    return `$${min.toLocaleString()} - $${max.toLocaleString()}`;
  };

  const experienceLabels = {
    entry: "Entry Level",
    mid: "Mid Level",
    senior: "Senior Level",
    executive: "Executive",
  };

  const jobTypeLabels = {
    full_time: "Full-time",
    part_time: "Part-time",
    contract: "Contract",
    internship: "Internship",
  };

  return (
    <Card className="overflow-hidden border-2 transition-all hover:border-primary hover:shadow-medium">
      <div className="p-4">
        <div className="mb-3 flex items-start justify-between">
          <div className="flex-1">
            <h3 className="mb-1 font-semibold text-foreground">{job.title}</h3>
            <p className="text-sm text-muted-foreground">{job.company}</p>
          </div>
          <Briefcase className="h-5 w-5 text-primary" />
        </div>

        <div className="mb-3 flex flex-wrap gap-2">
          <Badge variant="secondary" className="gap-1">
            <MapPin className="h-3 w-3" />
            {job.location}
          </Badge>
          <Badge variant="outline" className="gap-1">
            <Clock className="h-3 w-3" />
            {jobTypeLabels[job.job_type as keyof typeof jobTypeLabels]}
          </Badge>
          <Badge variant="outline">{experienceLabels[job.experience_level as keyof typeof experienceLabels]}</Badge>
        </div>

        {job.salary_min && (
          <div className="mb-3 flex items-center gap-2 text-sm">
            <DollarSign className="h-4 w-4 text-secondary" />
            <span className="font-medium text-foreground">{formatSalary(job.salary_min, job.salary_max)}</span>
          </div>
        )}

        {showDetails && (
          <div className="mb-4 space-y-3 animate-slide-up rounded-lg bg-accent/50 p-3">
            <div>
              <h4 className="mb-1 text-sm font-semibold text-foreground">Description</h4>
              <p className="text-sm text-muted-foreground">{job.description}</p>
            </div>
            <div>
              <h4 className="mb-1 text-sm font-semibold text-foreground">Requirements</h4>
              <p className="text-sm text-muted-foreground">{job.requirements}</p>
            </div>
            <div>
              <h4 className="mb-2 text-sm font-semibold text-foreground">Skills</h4>
              <div className="flex flex-wrap gap-1">
                {job.skills?.map((skill: string) => (
                  <Badge key={skill} variant="secondary" className="text-xs">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowDetails(!showDetails)}
            className="flex-1 gap-1"
          >
            {showDetails ? "Hide" : "Details"}
            <ChevronRight className={`h-4 w-4 transition-transform ${showDetails ? "rotate-90" : ""}`} />
          </Button>
          <Button
            size="sm"
            onClick={() => onApply(job)}
            className="flex-1 bg-gradient-primary shadow-soft hover:shadow-medium"
          >
            Apply Now
          </Button>
        </div>
      </div>
    </Card>
  );
};