import TroublePage from "@/components/TroublePage";

// Next sends this along with every page, so it stays small: no header or menu.
export default function NotFound() {
  return <TroublePage kind="missing" />;
}
