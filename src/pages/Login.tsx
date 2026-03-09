import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, LogIn } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { apiService } from "@/services/apiService";
import FoodIQLogo from "@/components/FoodIQLogo";

type LoginStep = "phone" | "otp" | "register";

const Login = () => {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [fullName, setFullName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState<LoginStep>("phone");
  const [phoneError, setPhoneError] = useState("");
  const [isProcessingLogin, setIsProcessingLogin] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { sendOTP, verifyOTP, user } = useAuth();

  useEffect(() => {
    // Only auto-navigate if user is already logged in AND we're not
    // in the middle of the login flow (OTP verification / registration)
    if (user && !isProcessingLogin) {
      navigate("/dashboard");
    }
  }, [user, navigate, isProcessingLogin]);

  const handleSendOTP = async () => {
    const digitsOnly = phoneNumber.replace(/\D/g, '');
    if (digitsOnly.length !== 10) {
      setPhoneError("Phone number must be exactly 10 digits");
      toast({
        title: "Error",
        description: "Phone number must be exactly 10 digits",
        variant: "destructive",
      });
      return;
    }
    setPhoneError("");

    const fullPhone = `+91${digitsOnly}`;
    setIsLoading(true);
    try {
      await sendOTP(fullPhone);
      setStep("otp");
      toast({
        title: "OTP Sent!",
        description: "Please check your phone for the verification code",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to send OTP",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (!otp) {
      toast({
        title: "Error",
        description: "Please enter the OTP",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setIsProcessingLogin(true);
    try {
      console.log("[Login] Verifying OTP...");
      await verifyOTP(otp);
      console.log("[Login] OTP verified, calling ensureUserExists...");

      // Small delay to let middleware auto-create finish if needed
      await new Promise((r) => setTimeout(r, 300));

      // Retry ensureUserExists up to 3 times (backend might be slow to create user)
      let response;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          response = await apiService.ensureUserExists();
          console.log("[Login] ensureUserExists response:", response);
          break;
        } catch (err) {
          console.warn(`[Login] ensureUserExists attempt ${attempt} failed:`, err);
          if (attempt === 3) throw err;
          await new Promise((r) => setTimeout(r, 500 * attempt));
        }
      }

      if (response?.success && response.data?.isNewUser) {
        // New user — ask for their name (keep isProcessingLogin true)
        setStep("register");
        toast({
          title: "Welcome! 🎉",
          description: "Just one more step — tell us your name",
        });
      } else {
        // Existing user — go straight to dashboard
        setIsProcessingLogin(false);
        toast({
          title: "Welcome back!",
          description: `Logged in as ${response?.data?.full_name || 'User'}`,
        });
        setTimeout(() => navigate("/dashboard"), 300);
      }
    } catch (error) {
      console.error("[Login] handleVerifyOTP error:", error);
      setIsProcessingLogin(false);
      toast({
        title: "Verification Error",
        description: error instanceof Error ? error.message : "Failed to verify. Is the backend server running?",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!fullName.trim()) {
      toast({
        title: "Error",
        description: "Please enter your name",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      console.log("[Login] Updating profile with name:", fullName.trim());
      await apiService.updateProfile({ full_name: fullName.trim() });
      console.log("[Login] Profile updated successfully");
      setIsProcessingLogin(false);
      toast({
        title: "Registration complete! 🎉",
        description: `Welcome to FoodIQ, ${fullName.trim()}!`,
      });
      setTimeout(() => navigate("/dashboard"), 300);
    } catch (error) {
      console.error("[Login] handleRegister error:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save profile. Is the backend server running?",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === "phone") await handleSendOTP();
    else if (step === "otp") await handleVerifyOTP();
    else if (step === "register") await handleRegister();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-secondary/30 to-primary/10 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2">
          <div className="flex justify-center mb-4">
            <FoodIQLogo size={72} className="drop-shadow-xl" />
          </div>
          <CardTitle className="text-3xl font-extrabold tracking-tight">
            Food<span className="text-[#f97415]">IQ</span>
          </CardTitle>
          <p className="text-xs text-muted-foreground font-medium tracking-widest uppercase">
            Smart Restaurant Portal
          </p>
          <CardDescription>
            {step === "register"
              ? "Complete your registration to get started"
              : "Sign in to your restaurant portal with phone verification"}
            {step === "phone" && (
              <>
                <br />
                <small className="text-muted-foreground">Demo: Use any phone number and OTP "123456"</small>
              </>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {step === "phone" && (
              <div className="space-y-2">
                <Label htmlFor="phoneNumber">Phone Number</Label>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-muted-foreground bg-secondary px-3 py-2 rounded-md border">+91</span>
                  <Input
                    id="phoneNumber"
                    type="tel"
                    placeholder="Enter 10-digit mobile number"
                    value={phoneNumber}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setPhoneNumber(val);
                      if (val.length === 10) setPhoneError("");
                    }}
                    maxLength={10}
                    className={phoneError ? "border-red-500" : ""}
                  />
                </div>
                {phoneError && (
                  <p className="text-sm text-red-500">{phoneError}</p>
                )}
              </div>
            )}

            {step === "otp" && (
              <div className="space-y-2">
                <Label htmlFor="otp">Verification Code</Label>
                <Input
                  id="otp"
                  type="text"
                  placeholder="Enter 6-digit code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  maxLength={6}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => {
                    setStep("phone");
                    setOtp("");
                  }}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  ← Change phone number
                </button>
              </div>
            )}

            {step === "register" && (
              <div className="space-y-4">
                <div className="rounded-lg bg-secondary/50 p-3 text-center">
                  <p className="text-sm text-muted-foreground">Registering as</p>
                  <p className="font-medium">+91{phoneNumber}</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fullName">Your Full Name</Label>
                  <Input
                    id="fullName"
                    type="text"
                    placeholder="Enter your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    autoFocus
                  />
                </div>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                "Please wait..."
              ) : step === "phone" ? (
                <>
                  <LogIn className="w-4 h-4 mr-2" />
                  Send OTP
                </>
              ) : step === "otp" ? (
                "Verify Code"
              ) : (
                <>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Complete Registration
                </>
              )}
            </Button>
          </form>
          <div id="recaptcha-container"></div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
