-- The old uncredentialed RSVP endpoint is superseded by save_rsvp and offline_rsvp.
drop function public.submit_rsvp(text,text,boolean);
