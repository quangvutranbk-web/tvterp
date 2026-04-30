import React from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Lock, User } from "lucide-react";
import { useLogin, useGetMe } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

const loginSchema = z.object({
  username: z.string().min(1, "Vui lòng nhập tên đăng nhập"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});

type LoginForm = z.infer<typeof loginSchema>;

export function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const login = useLogin();
  const { data: user, isLoading } = useGetMe();

  React.useEffect(() => {
    if (user) {
      setLocation("/");
    }
  }, [user, setLocation]);

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginForm) => {
    try {
      await login.mutateAsync({ data: values });
      setLocation("/");
    } catch (error) {
      toast({
        title: "Đăng nhập thất bại",
        description: "Sai tài khoản hoặc mật khẩu.",
        variant: "destructive",
      });
    }
  };

  if (isLoading || user) return null;

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-destructive/10 blur-[120px] rounded-full" />
      </div>

      <div className="w-full max-w-md relative z-10">
        <div className="bg-card border border-border shadow-xl rounded-xl overflow-hidden backdrop-blur-sm bg-card/95">
          <div className="bg-sidebar p-6 text-center border-b border-sidebar-border relative overflow-hidden">
            <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.05)_50%,transparent_75%)] bg-[length:250%_250%] animate-[shimmer_5s_infinite]" />
            <div className="relative z-10 flex flex-col items-center">
              <div className="h-20 w-20 rounded-xl flex items-center justify-center mb-4 overflow-hidden bg-white/10 ring-1 ring-white/20 p-1">
                <img src="/tvt-logo.png" alt="TVT ERP" className="w-full h-full object-contain" />
              </div>
              <h1 className="text-2xl font-bold text-sidebar-primary-foreground tracking-tight">TVT ERP</h1>
              <p className="text-sidebar-foreground/70 text-sm mt-1">Hệ thống quản lý sản xuất & vận hành</p>
            </div>
          </div>
          
          <div className="p-8">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <div className="relative">
                        <User className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                        <FormControl>
                          <Input 
                            placeholder="Tên đăng nhập" 
                            className="pl-10 h-12 bg-secondary/50 border-border focus-visible:ring-primary font-mono text-sm" 
                            {...field} 
                          />
                        </FormControl>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <div className="relative">
                        <Lock className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                        <FormControl>
                          <Input 
                            type="password" 
                            placeholder="Mật khẩu" 
                            className="pl-10 h-12 bg-secondary/50 border-border focus-visible:ring-primary font-mono text-sm" 
                            {...field} 
                          />
                        </FormControl>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <Button 
                  type="submit" 
                  className="w-full h-12 text-base font-semibold shadow-md transition-all active:scale-[0.98]" 
                  disabled={login.isPending}
                >
                  {login.isPending ? "Đang đăng nhập..." : "Vào hệ thống"}
                </Button>
              </form>
            </Form>

            <div className="mt-8 text-center text-xs text-muted-foreground font-mono">
              Demo credentials: <span className="text-foreground">admin</span> / <span className="text-foreground">admin123</span>
            </div>
          </div>
          <div className="px-8 py-3 bg-muted/30 border-t border-border text-center text-xs text-muted-foreground">
            © TVT ERP – Thiên Việt Thanh
          </div>
        </div>
      </div>
    </div>
  );
}