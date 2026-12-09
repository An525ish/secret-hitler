type Props = {
  data: readonly Record<string, unknown>[];
};

/** Emits JSON-LD script tags. Data must come from our seo constants, never user input. */
export function JsonLd({ data }: Props) {
  return (
    <>
      {data.map((item, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(item)}
        </script>
      ))}
    </>
  );
}
