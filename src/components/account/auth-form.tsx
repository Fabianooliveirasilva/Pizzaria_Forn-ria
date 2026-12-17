"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { createAuthClient } from "better-auth/react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { Field } from "@/components/cart/field";
import { signInForm, signUpForm } from "@/schemas/account";

export const authClient = createAuthClient();

const noop = () => () => {};

export function AuthForm({ mode, next }: { mode: "entrar" | "cadastro"; next: string }) {
  const signUp = mode === "cadastro";
  const [problem, setProblem] = useState("");
  // antes da hidratação um envio nativo não passaria pela validação
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ name?: string; email: string; password: string }>({ resolver: zodResolver(signUp ? signUpForm : signInForm) });

  const submit = handleSubmit(async (values) => {
    setProblem("");
    const { error } = signUp
      ? await authClient.signUp.email({ name: values.name!, email: values.email, password: values.password })
      : await authClient.signIn.email({ email: values.email, password: values.password });
    if (error) {
      // mensagens genéricas: não confirmam se um e-mail tem conta
      setProblem(
        error.status === 429
          ? "Muitas tentativas. Espere alguns minutos."
          : signUp
            ? "Não foi possível criar a conta. Se você já tem uma, entre."
            : "E-mail ou senha incorretos.",
      );
      return;
    }
    // navegação completa: o servidor passa a enxergar a sessão
    window.location.assign(next);
  });

  return (
    // method="post": a senha nunca vai parar na URL
    <form method="post" noValidate onSubmit={submit} className="grid max-w-md gap-4">
      {signUp && (
        <Field label="Nome" error={errors.name?.message}>
          {(p) => <input {...p} {...register("name")} autoComplete="name" />}
        </Field>
      )}
      <Field label="E-mail" error={errors.email?.message}>
        {(p) => <input {...p} {...register("email")} type="email" autoComplete="email" />}
      </Field>
      <Field label="Senha" error={errors.password?.message}>
        {(p) => <input {...p} {...register("password")} type="password" autoComplete={signUp ? "new-password" : "current-password"} />}
      </Field>
      {problem && (
        <p role="alert" className="text-ouro">
          {problem}
        </p>
      )}
      <button type="submit" disabled={!hydrated || isSubmitting} className="min-h-12 cursor-pointer rounded-full bg-farinha px-7 font-semibold text-preto disabled:opacity-45">
        {signUp ? "Criar conta" : "Entrar"}
      </button>
      <p>
        {signUp ? "Já tem conta? " : "Ainda não tem conta? "}
        <Link href={`${signUp ? "/entrar" : "/cadastro"}?next=${encodeURIComponent(next)}`} className="underline underline-offset-4">
          {signUp ? "Entrar" : "Criar conta"}
        </Link>
      </p>
    </form>
  );
}
