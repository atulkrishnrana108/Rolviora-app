"use client";

export default function GoogleLoginButton({ link = false }: { link?: boolean }) {
  return <form action="/api/auth/google/start" method="post" onSubmit={e => {
    const next = new URLSearchParams(window.location.search).get("next") || "/";
    (e.currentTarget.elements.namedItem("next") as HTMLInputElement).value = next;
  }}>
    <input type="hidden" name="next" defaultValue="/"/>
    {link && <input type="hidden" name="link" value="1"/>}
    <button type="submit" className="google-login-button">
      <svg aria-hidden="true" viewBox="0 0 48 48" width="20" height="20">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.62l6.87-6.87C35.9 2.34 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l8.01 6.21C12.46 13.72 17.73 9.5 24 9.5Z"/>
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.5-4.16 7.09-10.29 7.09-17.65Z"/>
        <path fill="#FBBC05" d="M10.57 28.57A14.4 14.4 0 0 1 9.8 24c0-1.59.28-3.13.77-4.57l-8.01-6.21A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l8.01-6.21Z"/>
        <path fill="#34A853" d="M24 48c6.48 0 11.92-2.13 15.89-5.8l-7.73-6c-2.13 1.44-4.87 2.3-8.16 2.3-6.27 0-11.54-4.22-13.43-9.93l-8.01 6.21C6.51 42.62 14.62 48 24 48Z"/>
      </svg>
      {link ? "Link Google account" : "Continue with Google"}
    </button>
  </form>;
}
