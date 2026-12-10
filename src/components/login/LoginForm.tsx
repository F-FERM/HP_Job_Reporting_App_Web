"use client";

import { IconEye, IconEyeOff, IconLock, IconUser } from "@tabler/icons-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "../ui/button";
import { useLogin } from "@/src/api/auth/login/hooks/create.hook";

interface LoginFormValues {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

const LoginForm = () => {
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

  const isBusy = isSubmitting || isPending;

  return (
    <div className="w-full max-w-[447px] mx-auto">
      {/* Card */}
      <div className="w-full border border-gray-200 bg-white rounded-[10px] px-5 sm:px-8 py-7 sm:py-10 flex flex-col box-border shadow-sm">
        <h2 className="text-2xl sm:text-[30px] leading-tight font-medium text-center font-[poppins] text-black">
          Welcome Back!
        </h2>
        <p className="text-sm sm:text-base font-normal mt-1 mb-6 sm:mb-9 text-center font-[poppins] text-black">
          Login to your account
        </p>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-4"
        >
          {/* Username or Email */}
          <div>
            <div
              className={`relative flex items-center border rounded-lg transition-colors focus-within:border-[#542452] shadow-sm overflow-hidden bg-white ${
                errors.identifier ? "border-red-400" : "border-gray-200"
              }`}
            >
              <span className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center text-gray-500">
                <IconUser
                  stroke={1.5}
                  className="w-6 h-6 sm:w-[28px] sm:h-[28px]"
                />
              </span>
              <input
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="Enter Your Username or Email"
                className="w-full min-h-[48px] sm:min-h-[55px] pl-11 sm:pl-14 pr-3 sm:pr-4 py-2 bg-transparent outline-none text-base sm:text-sm text-gray-700 placeholder-[#BCBCBC] placeholder:text-sm font-[poppins]"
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
              className={`relative flex items-center border rounded-lg transition-colors focus-within:border-[#542452] overflow-hidden shadow-sm bg-white ${
                errors.password ? "border-red-400" : "border-gray-200"
              }`}
            >
              <span className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center text-gray-500">
                <IconLock
                  stroke={1.5}
                  className="w-6 h-6 sm:w-[28px] sm:h-[28px]"
                />
              </span>
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Password"
                className="w-full min-h-[48px] sm:min-h-[55px] pl-11 sm:pl-14 pr-11 sm:pr-12 py-2 bg-transparent outline-none text-base sm:text-sm text-gray-700 placeholder-[#BCBCBC] placeholder:text-sm font-[poppins]"
                {...register("password", {
                  required: "Password is required",
                })}
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-1 top-1/2 -translate-y-1/2 h-10 w-10 focus:outline-none flex items-center justify-center cursor-pointer"
              >
                {showPassword ? (
                  <IconEye
                    stroke={1.5}
                    className="text-gray-400 w-[22px] h-[22px] sm:w-6 sm:h-6"
                  />
                ) : (
                  <IconEyeOff
                    stroke={1.5}
                    className="text-gray-400 w-[22px] h-[22px] sm:w-6 sm:h-6"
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

          {/* Remember Me */}
          {/* <div className="flex items-center">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                className="w-4 h-4 accent-primary"
                {...register("rememberMe")}
              />
              <span className="text-sm sm:text-base font-normal font-[poppins]">
                Remember Me
              </span>
            </label>
          </div> */}

          {/* Log In Button */}
         {/* Log In Button */}
<div className="flex justify-center mt-2 sm:mt-4">
  <Button
    type="submit"
    disabled={isBusy}
    className="!h-12 sm:!h-[52px] w-full sm:w-auto sm:!px-20 !text-base !font-medium !rounded-md font-[poppins] bg-primary hover:bg-primary/80 text-white transition-colors disabled:opacity-60 cursor-pointer"
  >
    {isBusy ? "Logging in…" : "Log In"}
  </Button>
</div>
        </form>
      </div>
    </div>
  );
};

export default LoginForm;