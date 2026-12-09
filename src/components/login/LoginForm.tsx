"use client";

import { IconEye, IconEyeOff, IconLock, IconMail } from "@tabler/icons-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "../ui/button";
import Link from "next/link";
import { useLogin } from "@/src/api/auth/login/hooks/create.hook";

interface LoginFormValues {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

interface LoginFormProps {
  onForgotPassword?: () => void;
}

const LoginForm = ({ onForgotPassword }: LoginFormProps) => {
  const [showPassword, setShowPassword] = useState(false);

  const { mutate: userLogin, isPending } = useLogin();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>();

  const onSubmit = async (data: LoginFormValues) => {
    userLogin({
      username: data.identifier,
      password: data.password,
    });
  };

  return (
    <div className="w-full max-w-[447px] mx-auto px-4 sm:px-0">
      {/* Card */}
      <div className="w-full border border-gray-200 bg-white rounded-[10px] px-4 xs:px-6 sm:px-8 pt-5 sm:pt-8 pb-9 sm:pb-10 flex flex-col box-border shadow-sm ">
        <h2 className="text-2xl sm:text-[30px] font-medium text-center font-[poppins] text-[#000000]">
          Welcome Back!
        </h2>
        <p className="text-sm sm:text-base font-normal mb-7 sm:mb-9 text-center font-[poppins] text-[#000000]">
          Login to your account
        </p>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4 flex-1 flex flex-col"
        >
          {/* Username or Email */}
          <div>
            <div
              className={`relative flex items-center border rounded-lg transition-colors focus-within:border-[#542452] shadow-sm overflow-hidden bg-white ${
                errors.identifier ? "border-red-400" : "border-gray-200"
              }`}
            >
              <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center">
                <IconMail
                  size={26}
                  stroke={1.5}
                  className="sm:w-[30px] sm:h-[30px] ml-2 "
                />
              </div>
              <input
                type="text"
                placeholder="Enter Your Username or Email"
                className="w-full min-h-[48px] sm:min-h-[55px] pl-12 sm:pl-14 pr-4 py-2 bg-transparent outline-none text-sm text-gray-600 placeholder-[#BCBCBC] placeholder:text-xs sm:placeholder:text-sm font-[poppins] placeholder:ml-1"
                {...register("identifier", {
                  required: "Username or email is required",
                  validate: (value) => {
                    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
                    const isUsername = /^[a-zA-Z0-9._-]{3,}$/.test(value);
                    return (
                      isEmail ||
                      isUsername ||
                      "Enter a valid username or email address"
                    );
                  },
                })}
              />
            </div>
            {errors.identifier && (
              <p className="text-red-400 text-xs mt-1 ml-1">
                {errors.identifier.message}
              </p>
            )}
          </div>

          {/* Password */}
          <div>
            <div
              className={`relative flex items-center border rounded-lg transition-colors focus-within:border-primary overflow-hidden mb-2 shadow-sm bg-white ${
                errors.password ? "border-red-400" : "border-gray-200"
              }`}
            >
              <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center">
                <IconLock
                  size={26}
                  stroke={1.5}
                  className="sm:w-[30px] sm:h-[30px] ml-2"
                />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                className="w-full min-h-[48px] sm:min-h-[55px] pl-12 sm:pl-14 pr-10 sm:pr-12 py-2 bg-transparent outline-none text-sm text-gray-600 placeholder-[#BCBCBC] placeholder:text-xs sm:placeholder:text-sm font-[poppins]"
                {...register("password", {
                  required: "Password is required",
                })}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 focus:outline-none flex items-center justify-center"
              >
                {showPassword ? (
                  <IconEye
                    size={22}
                    stroke={1.5}
                    className="text-gray-300 cursor-pointer sm:w-[25px] sm:h-[25px]"
                  />
                ) : (
                  <IconEyeOff
                    size={22}
                    stroke={1.5}
                    className="text-gray-300 cursor-pointer sm:w-[25px] sm:h-[25px]"
                  />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-red-400 text-xs mt-1 ml-1">
                {errors.password.message}
              </p>
            )}
          </div>

          {/* Remember Me & Forgot Password */}
          <div className="flex items-center justify-between mb-7 sm:mb-9 flex-wrap gap-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                className="w-3.5 h-3.5 accent-primary"
                {...register("rememberMe")}
              />
              <span className="text-sm sm:text-lg font-normal font-[poppins]">
                Remember Me
              </span>
            </label>
            <button
              type="button"
              onClick={onForgotPassword}
              className="text-sm sm:text-lg text-primary hover:underline font-[poppins] cursor-pointer"
            >
              Forgot Password?
            </button>
          </div>

          {/* Log In Button */}
          <div className="flex justify-center mb-8 sm:mb-10">
            <Button
              type="submit"
              variant={"create"}
              disabled={isSubmitting || isPending}
              className="px-12 sm:px-16 font-[poppins] py-2.5 sm:py-3 bg-primary hover:bg-primary/80 text-white  font-medium text-base rounded-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting || isPending ? "Logging in…" : "Log In"}
            </Button>
          </div>
        </form>

        {/* Sign Up */}
        <p className="text-center font-normal text-base sm:text-[18px] font-[poppins] mb-2 sm:mb-3">
          Don&apos;t have account?{" "}
          <Link
            href="/signup"
            className="text-primary font-medium hover:underline font-[poppins]"
          >
            Sign Up
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginForm;
