'use server';

import {createSession, decrypt} from "@/libs/session";
import {cookies} from "next/headers";
import {cache} from "react";
import {redirect} from "next/navigation";
import {fetcher} from "@/libs/fetcher";

export const verifyAuth = cache(async () => {
  const cookie = (await cookies()).get('session')?.value
  if (!cookie) {
    return null;
  }

  const session = await decrypt(cookie)
  if (!session?.accessToken) {
    return null;
  }

  // try {
  //   await getMe();
  // } catch (e) {
  //   console.error("Failed to verify auth:", e);
  //   // If the token is invalid, we should clear the session
  //   const cookieStore = await cookies();
  //   cookieStore.delete('session');
  //   return null;
  // }

  return { accessToken: session.accessToken };
});

export const register = async (payload: {
  name: string;
  email: string;
  phoneNumber: string;
  password: string;
  gender: string;
  referralCode?: string;
}) => {
  const res = await fetch(`${process.env.API_URL || process.env.NEXT_PUBLIC_API_URL}/auth/register`, {
    method: 'POST',
    body: JSON.stringify(payload),
    headers: {
      'Content-Type': 'application/json',
    },
  });
  if (!res.ok) {
    const {message} = await res.json()
    throw new Error(message);
  }
  const { accessToken, refreshToken } = await res.json() as { accessToken: string; refreshToken: string };
  await createSession(accessToken);
}

export const loginPickStudents = async (payload: {
  phoneNumber: string;
  password: string;
}) => {
  const res = await fetch(`${process.env.API_URL || process.env.NEXT_PUBLIC_API_URL}/auth/student/login-pick-students`, {
    method: 'POST',
    body: JSON.stringify(payload),
    headers: {
      'Content-Type': 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error(res.statusText);
  }
  return await res.json() as { name: string; id: number; accessToken: string; code: string }[];
}

export const loginWithStudentToken = async (accessToken: string) => {
  await createSession(accessToken);
}

export const login = async (payload: {
  phoneNumber: string;
  password: string;
}) => {
  const res = await fetch(`${process.env.API_URL || process.env.NEXT_PUBLIC_API_URL}/auth/student/login`, {
    method: 'POST',
    body: JSON.stringify(payload),
    headers: {
      'Content-Type': 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error(res.statusText);
  }
  const { accessToken, id } = await res.json() as { accessToken: string; id: number };
  await createSession(accessToken);
  // return { accessToken, refreshToken }
}

export const getStudents = async () => {
  const res = await fetcher('POST', `/auth/student/pick-students`);
  if (!res.ok) {
    throw new Error(res.statusText);
  }
  return await res.json() as { name: string; id: number; accessToken: string; code: string }[];
}

export const logout = async () => {
  const cookieStore = await cookies();
  cookieStore.delete('session');
  redirect(`/`);
}

export const recoverMemberPassword = async (payload: {
  phoneNumber: string;
  memberCode: string;
}) => {
  const phoneNumber = payload.phoneNumber?.trim();
  const memberCode = payload.memberCode?.trim();
  if (!phoneNumber || !memberCode) {
    throw new Error('Phone number and member code are required');
  }

  const students = await loginPickStudents({phoneNumber, password: memberCode});
  // A successful family login returns every student registered to this phone.
  const acceptedCodes = [memberCode.toLowerCase()];
  if (/^\d+$/.test(memberCode)) acceptedCodes.push(`eva${memberCode}`);
  const matches = students.filter(student => acceptedCodes.includes(student.code?.toLowerCase()));
  const [member] = matches;
  if (matches.length !== 1 || !member.accessToken) {
    throw new Error('Member details did not match');
  }

  const res = await fetch(`${process.env.API_URL || process.env.NEXT_PUBLIC_API_URL}/auth/student/update-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${member.accessToken}`,
    },
    body: JSON.stringify({password: member.code}),
  });
  if (!res.ok) {
    throw new Error('Password reset failed');
  }
  await createSession(member.accessToken);
}

export const updatePassword = async (payload: {
  password: string;
}) => {
  const res = await fetcher('POST', `/auth/student/update-password`, payload);
  if (!res.ok) {
    const {message} = await res.json()
    throw new Error(message || res.statusText);
  }
}
