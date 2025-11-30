import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Shield, CheckCircle2 } from "lucide-react";

interface ApplicationFormProps {
  job: any;
  onSubmit: () => void;
}

export const ApplicationForm = ({ job, onSubmit }: ApplicationFormProps) => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    coverLetter: "",
  });
  const [otpData, setOtpData] = useState({
    code: "",
    sent: false,
    verified: false,
    sending: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSendOTP = async () => {
    if (!formData.phone) {
      toast.error("Please enter your phone number first");
      return;
    }

    // Basic phone validation
    const phoneRegex = /^[+]?[\d\s()-]{10,}$/;
    if (!phoneRegex.test(formData.phone)) {
      toast.error("Please enter a valid phone number");
      return;
    }

    setOtpData({ ...otpData, sending: true });

    try {
      const { data, error } = await supabase.functions.invoke("send-otp", {
        body: { phoneNumber: formData.phone },
      });

      if (error) throw error;

      setOtpData({ ...otpData, sent: true, sending: false });
      
      // For demo: Show the OTP in a toast
      if (data.demoOTP) {
        toast.success(
          `OTP sent! For demo purposes, your code is: ${data.demoOTP}`,
          {
            duration: 15000,
            description: "In production, this would be sent via SMS",
          }
        );
      } else {
        toast.success("OTP sent to your phone!");
      }
    } catch (error: any) {
      console.error("Error sending OTP:", error);
      toast.error("Failed to send OTP. Please try again.");
      setOtpData({ ...otpData, sending: false });
    }
  };

  const handleVerifyOTP = async () => {
    if (!otpData.code) {
      toast.error("Please enter the OTP code");
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke("verify-otp", {
        body: {
          phoneNumber: formData.phone,
          otpCode: otpData.code,
        },
      });

      if (error) throw error;

      if (data.success) {
        setOtpData({ ...otpData, verified: true });
        toast.success("Phone number verified successfully! ✓", {
          icon: <CheckCircle2 className="h-5 w-5 text-secondary" />,
        });
      } else {
        toast.error(data.error || "Invalid OTP code");
      }
    } catch (error: any) {
      console.error("Error verifying OTP:", error);
      toast.error("Failed to verify OTP. Please try again.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.phone) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (!otpData.verified) {
      toast.error("Please verify your phone number with OTP");
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase.from("job_applications").insert({
        job_id: job.id,
        applicant_name: formData.name,
        applicant_email: formData.email,
        applicant_phone: formData.phone,
        cover_letter: formData.coverLetter,
        status: "submitted",
      });

      if (error) throw error;

      toast.success("Application submitted successfully!");
      onSubmit();
    } catch (error: any) {
      console.error("Error submitting application:", error);
      toast.error("Failed to submit application. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="animate-slide-up border-2 p-4">
      <div className="mb-4 flex items-center gap-2">
        <Shield className="h-5 w-5 text-primary" />
        <h3 className="font-semibold text-foreground">Secure Application Form</h3>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="name" className="text-sm font-medium">
            Full Name *
          </Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="John Doe"
            required
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="email" className="text-sm font-medium">
            Email Address *
          </Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="john@example.com"
            required
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="phone" className="text-sm font-medium">
            Phone Number * (with OTP Verification)
          </Label>
          <div className="mt-1 space-y-2">
            <div className="flex gap-2">
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => {
                  setFormData({ ...formData, phone: e.target.value });
                  setOtpData({ code: "", sent: false, verified: false, sending: false });
                }}
                placeholder="+1 (555) 123-4567"
                required
                disabled={otpData.verified}
                className={otpData.verified ? "bg-accent" : ""}
              />
              {!otpData.verified && (
                <Button
                  type="button"
                  onClick={handleSendOTP}
                  disabled={otpData.sending || !formData.phone}
                  variant="outline"
                  className="whitespace-nowrap"
                >
                  {otpData.sending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : otpData.sent ? (
                    "Resend OTP"
                  ) : (
                    "Send OTP"
                  )}
                </Button>
              )}
              {otpData.verified && (
                <Button
                  type="button"
                  disabled
                  className="bg-secondary text-secondary-foreground"
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Verified
                </Button>
              )}
            </div>

            {otpData.sent && !otpData.verified && (
              <div className="animate-slide-up space-y-2 rounded-lg bg-accent/50 p-3">
                <Label htmlFor="otp" className="text-sm font-medium">
                  Enter 6-digit OTP Code
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="otp"
                    type="text"
                    value={otpData.code}
                    onChange={(e) => setOtpData({ ...otpData, code: e.target.value })}
                    placeholder="123456"
                    maxLength={6}
                    className="font-mono text-lg tracking-wider"
                  />
                  <Button
                    type="button"
                    onClick={handleVerifyOTP}
                    disabled={otpData.code.length !== 6}
                  >
                    Verify
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  OTP expires in 10 minutes. Didn't receive it? Click "Resend OTP"
                </p>
              </div>
            )}

            {otpData.verified && (
              <Alert className="border-secondary bg-secondary/10">
                <CheckCircle2 className="h-4 w-4 text-secondary" />
                <AlertDescription className="ml-2 text-sm text-foreground">
                  Phone number verified successfully!
                </AlertDescription>
              </Alert>
            )}
          </div>
        </div>

        <div>
          <Label htmlFor="coverLetter" className="text-sm font-medium">
            Cover Letter (Optional)
          </Label>
          <Textarea
            id="coverLetter"
            value={formData.coverLetter}
            onChange={(e) => setFormData({ ...formData, coverLetter: e.target.value })}
            placeholder="Tell us why you're a great fit for this role..."
            rows={4}
            className="mt-1"
          />
        </div>

        <Button
          type="submit"
          disabled={isSubmitting || !otpData.verified}
          className="w-full bg-gradient-primary shadow-medium hover:shadow-strong"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Submitting...
            </>
          ) : (
            "Submit Application"
          )}
        </Button>

        {!otpData.verified && (
          <p className="text-center text-xs text-muted-foreground">
            You must verify your phone number before submitting
          </p>
        )}
      </form>
    </Card>
  );
};