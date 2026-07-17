
DROP POLICY IF EXISTS "Users can reserve/release slots" ON public.parking_slots;

CREATE OR REPLACE FUNCTION public.set_slot_status(_slot_id UUID, _status slot_status)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  UPDATE public.parking_slots SET status = _status WHERE id = _slot_id;
END; $$;

REVOKE EXECUTE ON FUNCTION public.set_slot_status(UUID, slot_status) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_slot_status(UUID, slot_status) TO authenticated;
