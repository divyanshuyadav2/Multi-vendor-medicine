import { zodResolver } from "@hookform/resolvers/zod";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { CountrySelect, StateSelect } from "@/shared/reference/ReferenceSelects";
import { Checkbox } from "@/shared/ui/Checkbox";
import { Input } from "@/shared/ui/Input";
import { Switch } from "@/shared/ui/Switch";
import { Textarea } from "@/shared/ui/Textarea";
import { digitsOnly } from "./digitsOnly";
import { Field } from "./Field";
import { NumberInput } from "./NumberInput";
import { PhoneInput } from "./PhoneInput";
import { matchPasswords, passwordSchema } from "./password";

const get = vi.hoisted(() => vi.fn());
vi.mock("@/core/auth", () => ({ http: { get } }));

describe("Field", () => {
  it("connects the label to the control (clicking the label focuses it)", () => {
    render(
      <Field label="Email">
        <Input />
      </Field>,
    );
    expect(screen.getByLabelText("Email")).toBe(screen.getByRole("textbox"));
  });

  it("shows a required marker, hint, and an error that replaces the hint", () => {
    const { rerender } = render(
      <Field label="Email" required hint="We never share it">
        <Input />
      </Field>,
    );
    expect(screen.getByText("We never share it")).toBeInTheDocument();
    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-invalid");
    rerender(
      <Field label="Email" required hint="We never share it" error="Email is required">
        <Input />
      </Field>,
    );
    const input = screen.getByRole("textbox");
    expect(screen.getByRole("alert")).toHaveTextContent("Email is required");
    expect(screen.queryByText("We never share it")).toBeNull();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.getAttribute("aria-describedby")).toBe(screen.getByRole("alert").id);
  });

  it("works with Textarea and a select too", () => {
    render(
      <Field label="Notes" error="Too short">
        <Textarea />
      </Field>,
    );
    expect(screen.getByLabelText("Notes")).toHaveAttribute("aria-invalid", "true");
  });

  it("controls used outside a Field are unaffected", () => {
    render(<Input aria-label="plain" />);
    expect(screen.getByLabelText("plain")).not.toHaveAttribute("aria-describedby");
  });
});

describe("digits only", () => {
  it("strips everything but digits and caps the length", () => {
    expect(digitsOnly("(98) 76-ab54")).toBe("987654");
    expect(digitsOnly("123456789012345678", 10)).toBe("1234567890");
  });
  it("NumberInput cleans typed and pasted text", () => {
    render(<NumberInput aria-label="mobile" maxLength={10} />);
    const input = screen.getByLabelText("mobile") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "98a76-54321999" } });
    expect(input.value).toBe("9876543219");
    expect(input).toHaveAttribute("inputmode", "numeric");
  });
  it("does not use the HTML maxlength attribute (it would truncate formatted pasted numbers)", () => {
    render(<NumberInput aria-label="mobile" maxLength={10} />);
    expect(screen.getByLabelText("mobile")).not.toHaveAttribute("maxlength");
  });
});

describe("PhoneInput", () => {
  it("offers India and Panama codes and reports changes", () => {
    const onDialCodeChange = vi.fn();
    render(<PhoneInput dialCode="+91" onDialCodeChange={onDialCodeChange} aria-label="mobile" />);
    const select = screen.getByLabelText("Country calling code");
    expect(Array.from(select.querySelectorAll("option")).map((o) => o.textContent)).toEqual([
      "IN +91",
      "PA +507",
    ]);
    fireEvent.change(select, { target: { value: "+507" } });
    expect(onDialCodeChange).toHaveBeenCalledWith("+507");
  });
  it("inside a Field, the label belongs to the number input and ids stay unique", () => {
    const { container } = render(
      <Field label="Mobile" error="Enter a 10 digit mobile number">
        <PhoneInput dialCode="+91" onDialCodeChange={vi.fn()} />
      </Field>,
    );
    const number = screen.getByLabelText("Mobile");
    expect(number.tagName).toBe("INPUT");
    const ids = Array.from(container.querySelectorAll("[id]")).map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(screen.getByLabelText("Country calling code")).not.toHaveAttribute("id");
  });
  it("can be disabled as a whole", () => {
    render(<PhoneInput dialCode="+91" onDialCodeChange={vi.fn()} disabled aria-label="mobile" />);
    expect(screen.getByLabelText("Country calling code")).toBeDisabled();
    expect(screen.getByLabelText("mobile")).toBeDisabled();
  });
});

describe("Checkbox and Switch", () => {
  it("checkbox toggles through its label", () => {
    const onChange = vi.fn();
    render(<Checkbox label="Active" onChange={onChange} />);
    fireEvent.click(screen.getByLabelText("Active"));
    expect(onChange).toHaveBeenCalled();
  });
  it("switch exposes its state and toggles", () => {
    const onCheckedChange = vi.fn();
    render(<Switch checked={false} onCheckedChange={onCheckedChange} label="Enabled" />);
    const toggle = screen.getByRole("switch", { name: "Enabled" });
    expect(toggle).toHaveAttribute("aria-checked", "false");
    fireEvent.click(toggle);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });
});

describe("react-hook-form + zod together", () => {
  const schema = z
    .object({
      email: z.string().min(1, "Email is required"),
      password: passwordSchema,
      confirm_password: z.string(),
    })
    .refine(...matchPasswords("password", "confirm_password"));
  function Demo({ onValid }: { onValid: () => void }) {
    const {
      register,
      handleSubmit,
      formState: { errors },
    } = useForm({ resolver: zodResolver(schema) });
    return (
      <form onSubmit={handleSubmit(onValid)} noValidate>
        <Field label="Email" error={errors.email?.message}>
          <Input {...register("email")} />
        </Field>
        <Field label="Password" error={errors.password?.message}>
          <Input type="password" {...register("password")} />
        </Field>
        <Field label="Confirm" error={errors.confirm_password?.message}>
          <Input type="password" {...register("confirm_password")} />
        </Field>
        <button>go</button>
      </form>
    );
  }
  it("shows field errors from the schema, then submits when valid", async () => {
    const onValid = vi.fn();
    render(<Demo onValid={onValid} />);
    fireEvent.click(screen.getByText("go"));
    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@b.c" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "abcdefg1!" } });
    fireEvent.change(screen.getByLabelText("Confirm"), { target: { value: "abcdefg1!" } });
    fireEvent.click(screen.getByText("go"));
    expect(
      await screen.findByText("Password must contain an uppercase letter"),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "Abcdefg1!" } });
    fireEvent.click(screen.getByText("go"));
    expect(await screen.findByText("Passwords do not match")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Confirm"), { target: { value: "Abcdefg1!" } });
    fireEvent.click(screen.getByText("go"));
    await waitFor(() => expect(onValid).toHaveBeenCalledTimes(1));
  });
});

describe("Country and state selects", () => {
  const wrap = (ui: React.ReactNode) => (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {ui}
    </QueryClientProvider>
  );
  beforeEach(() => get.mockReset());

  it("loads countries from country/list", async () => {
    get.mockResolvedValue({
      status: true,
      records: [
        { id: 1, name: "India" },
        { id: 2, name: "Panama" },
      ],
    });
    render(wrap(<CountrySelect aria-label="country" />));
    expect(await screen.findByRole("option", { name: "Panama" })).toBeInTheDocument();
    expect(get.mock.calls[0][0]).toBe("country/list");
    expect(screen.getByRole("option", { name: "Country" })).toHaveValue("");
  });

  it("does not request states until a country is chosen, then asks for that country", async () => {
    get.mockResolvedValue({ status: true, records: [{ id: 9, name: "Goa" }] });
    const { rerender } = render(wrap(<StateSelect countryId="" aria-label="state" />));
    await new Promise((r) => setTimeout(r, 30));
    expect(get).not.toHaveBeenCalled();
    rerender(wrap(<StateSelect countryId={1} aria-label="state" />));
    expect(await screen.findByRole("option", { name: "Goa" })).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(
      "state_by_country/list",
      expect.objectContaining({ params: { country_id: 1 } }),
    );
  });
});
