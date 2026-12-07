export default function AuthLayout({ children }: LayoutProps<"/">) {
  return <div className="mx-auto mt-6 w-full max-w-md">{children}</div>;
}
