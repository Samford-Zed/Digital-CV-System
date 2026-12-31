import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { registerSchema, type RegisterFormValues } from './register.schema';

export function registrationPayload(values: RegisterFormValues) {
  return {
    firstName: values.firstName,
    lastName: values.lastName,
    email: values.email,
    phoneNumber: values.phoneNumber,
    accountType: values.accountType,
    password: values.password,
    acceptedTerms: values.acceptedTerms,
  };
}

export function RegisterForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { accountType: 'STUDENT', acceptedTerms: false, phoneNumber: '' },
  });

  async function submit(values: RegisterFormValues) {
    try {
      const response = await api.post<{ data: { emailVerificationRequired: boolean } }>('/auth/register', registrationPayload(values));
      toast.success(response.data.data.emailVerificationRequired ? 'Check your email to verify your account' : 'Account created. You can now sign in.');
    } catch (error: unknown) {
      const responseMessage = (error as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message;
      toast.error(responseMessage ?? 'Could not create your account. Please try again.');
    }
  }

  return <form onSubmit={handleSubmit(submit)} className="auth-form" noValidate>
    <div className="form-row">
      <label>First name<input autoComplete="given-name" {...register('firstName')}/>{errors.firstName&&<small className="field-error">{errors.firstName.message}</small>}</label>
      <label>Last name<input autoComplete="family-name" {...register('lastName')}/>{errors.lastName&&<small className="field-error">{errors.lastName.message}</small>}</label>
    </div>
    <label>Email address<input type="email" autoComplete="email" {...register('email')}/>{errors.email&&<small className="field-error">{errors.email.message}</small>}</label>
    <label>Phone number <span className="optional">Optional</span><input type="tel" autoComplete="tel" {...register('phoneNumber')}/>{errors.phoneNumber&&<small className="field-error">{errors.phoneNumber.message}</small>}</label>
    <label>Account type<select {...register('accountType')}><option value="STUDENT">Student</option><option value="RECRUITER">Recruiter</option></select></label>
    <label>Password<span className="password-field"><input type={showPassword?'text':'password'} autoComplete="new-password" {...register('password')}/><button type="button" className="password-toggle" onClick={()=>setShowPassword(!showPassword)} aria-label={showPassword?'Hide password':'Show password'}>{showPassword?<EyeOff size={16}/>:<Eye size={16}/>}</button></span>{errors.password&&<small className="field-error">{errors.password.message}</small>}<small>12+ characters with uppercase, lowercase, number.</small></label>
    <label>Confirm password<span className="password-field"><input type={showConfirmation?'text':'password'} autoComplete="new-password" {...register('confirmPassword')}/><button type="button" className="password-toggle" onClick={()=>setShowConfirmation(!showConfirmation)} aria-label={showConfirmation?'Hide password confirmation':'Show password confirmation'}>{showConfirmation?<EyeOff size={16}/>:<Eye size={16}/>}</button></span>{errors.confirmPassword&&<small className="field-error">{errors.confirmPassword.message}</small>}</label>
    <label className="check-label"><input type="checkbox" {...register('acceptedTerms')}/>I accept the terms of use and privacy notice.</label>
    {errors.acceptedTerms&&<small className="field-error">{errors.acceptedTerms.message}</small>}
    <button className="button button-primary full" disabled={isSubmitting}>{isSubmitting?'Creating account…':'Create account'} <ArrowRight size={16}/></button>
    <p className="form-switch">Already have an account? <Link to="/login">Sign in</Link></p>
  </form>;
}
