"use client";

import { GraduationCapIcon, IdCardIcon, LockKeyholeIcon, UserRoundCheckIcon } from "lucide-react";

import { FormField, invalidProps } from "@/components/shared/form-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { FieldGroup } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFormAction } from "@/hooks/use-form-action";
import { loginStaffAction, loginStudentAction } from "../actions";

function NationalIdInput({ id, error }: { id: string; error?: string }) {
  return (
    <InputGroup className="h-11">
      <InputGroupInput
        id={id}
        name="nationalId"
        inputMode="numeric"
        autoComplete="username"
        maxLength={9}
        dir="ltr"
        placeholder="000000000"
        className="tabular text-start tracking-wider"
        required
        {...invalidProps(id, error)}
      />
      <InputGroupAddon>
        <IdCardIcon />
      </InputGroupAddon>
    </InputGroup>
  );
}

function StaffLoginForm() {
  const { onSubmit, pending, errorFor } = useFormAction(loginStaffAction);

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <FieldGroup className="gap-4">
        <FormField id="staff-national-id" label="رقم الهوية" error={errorFor("nationalId")} required>
          <NationalIdInput id="staff-national-id" error={errorFor("nationalId")} />
        </FormField>
        <FormField id="staff-password" label="كلمة المرور" error={errorFor("password")} required>
          <InputGroup className="h-11">
            <InputGroupInput
              id="staff-password"
              name="password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              type="password"
              autoComplete="current-password"
              dir="ltr"
              className="text-start"
              required
              {...invalidProps("staff-password", errorFor("password"))}
            />
            <InputGroupAddon>
              <LockKeyholeIcon />
            </InputGroupAddon>
          </InputGroup>
        </FormField>
      </FieldGroup>
      <SubmitButton pending={pending} pendingLabel="جارٍ الدخول…" size="lg" className="h-11 w-full text-base">
        دخول
      </SubmitButton>
    </form>
  );
}

function StudentLoginForm() {
  const { onSubmit, pending, errorFor } = useFormAction(loginStudentAction);

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <FormField
        id="student-national-id"
        label="رقم الهوية"
        error={errorFor("nationalId")}
        description="إن لم تكن مسجّلاً سننقلك لتعبئة بياناتك وإرسالها للاعتماد."
        required
      >
        <NationalIdInput id="student-national-id" error={errorFor("nationalId")} />
      </FormField>
      <SubmitButton pending={pending} pendingLabel="جارٍ التحقق…" size="lg" className="h-11 w-full text-base">
        متابعة
      </SubmitButton>
    </form>
  );
}

const TAB_CLASS =
  "gap-2 data-[state=active]:bg-card data-[state=active]:font-semibold data-[state=active]:text-primary data-[state=active]:shadow-soft";

export function LoginForm() {
  return (
    <Tabs defaultValue="staff" className="gap-6">
      <TabsList className="grid h-11 w-full grid-cols-2 bg-muted p-1">
        <TabsTrigger value="staff" className={TAB_CLASS}>
          <UserRoundCheckIcon />
          محفّظ / إدارة
        </TabsTrigger>
        <TabsTrigger value="student" className={TAB_CLASS}>
          <GraduationCapIcon />
          طالب
        </TabsTrigger>
      </TabsList>
      <TabsContent value="staff">
        <StaffLoginForm />
      </TabsContent>
      <TabsContent value="student">
        <StudentLoginForm />
      </TabsContent>
    </Tabs>
  );
}
